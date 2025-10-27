import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Car, Plus, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import { doc, updateDoc, arrayUnion, getFirestore } from "firebase/firestore";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useToast } from "./ui/use-toast";

interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: string;
  licensePlate: string;
}

export default function UserProfile() {
  const { currentUser } = useAuth();
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    make: "",
    model: "",
    year: "",
    licensePlate: ""
  });
  const { toast } = useToast();
  const db = getFirestore();

  if (!currentUser) return null;

  // Extract first letters of first and last name for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const handleAddVehicle = async () => {
    if (!currentUser) return;
    
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const vehicleData = {
        id: Date.now().toString(),
        ...newVehicle
      };
      
      await updateDoc(userRef, {
        vehicles: arrayUnion(vehicleData)
      });

      // Update local state
      currentUser.vehicles = [...(currentUser.vehicles || []), vehicleData];
      
      // Reset form
      setNewVehicle({
        make: "",
        model: "",
        year: "",
        licensePlate: ""
      });
      setIsAddingVehicle(false);
      
      toast({
        title: "Success",
        description: "Vehicle added successfully!",
      });
    } catch (error) {
      console.error("Error adding vehicle:", error);
      toast({
        title: "Error",
        description: "Failed to add vehicle. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={currentUser.photoURL || ""} alt={currentUser.displayName || ""} />
              <AvatarFallback>
                {currentUser.displayName ? getInitials(currentUser.displayName) : 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-2xl font-bold">{currentUser.displayName || 'User'}</h2>
              <p className="text-muted-foreground">{currentUser.email}</p>
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {currentUser.role?.toUpperCase() || 'USER'}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Phone</p>
              <p>{currentUser.phone || 'Not provided'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Member Since</p>
              <p>
                {currentUser.createdAt?.toDate
                  ? new Date(currentUser.createdAt.toDate()).toLocaleDateString()
                  : 'N/A'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Car className="h-5 w-5" />
              <span>My Vehicles</span>
            </CardTitle>
            <Button 
              size="sm" 
              variant={isAddingVehicle ? "outline" : "default"}
              onClick={() => setIsAddingVehicle(!isAddingVehicle)}
            >
              {isAddingVehicle ? (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Vehicle
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isAddingVehicle && (
            <div className="mb-6 p-4 border rounded-lg space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="make">Make</Label>
                  <Input
                    id="make"
                    value={newVehicle.make}
                    onChange={(e) => setNewVehicle({...newVehicle, make: e.target.value})}
                    placeholder="e.g., Toyota"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model">Model</Label>
                  <Input
                    id="model"
                    value={newVehicle.model}
                    onChange={(e) => setNewVehicle({...newVehicle, model: e.target.value})}
                    placeholder="e.g., Camry"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">Year</Label>
                  <Input
                    id="year"
                    type="number"
                    value={newVehicle.year}
                    onChange={(e) => setNewVehicle({...newVehicle, year: e.target.value})}
                    placeholder="e.g., 2020"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="licensePlate">License Plate</Label>
                  <Input
                    id="licensePlate"
                    value={newVehicle.licensePlate}
                    onChange={(e) => setNewVehicle({...newVehicle, licensePlate: e.target.value})}
                    placeholder="e.g., ABC123"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsAddingVehicle(false);
                    setNewVehicle({
                      make: "",
                      model: "",
                      year: "",
                      licensePlate: ""
                    });
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleAddVehicle}
                  disabled={!newVehicle.make || !newVehicle.model || !newVehicle.year || !newVehicle.licensePlate}
                >
                  Save Vehicle
                </Button>
              </div>
            </div>
          )}
          {currentUser.vehicles?.length > 0 ? (
            <div className="space-y-4">
              {currentUser.vehicles.map((vehicle: Vehicle, index: number) => (
                <div key={vehicle.id || index} className="rounded-lg border p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{vehicle.make} {vehicle.model}</p>
                      <p className="text-sm text-muted-foreground">{vehicle.year} • {vehicle.licensePlate}</p>
                    </div>
                    <Button variant="outline" size="sm">Edit</Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No vehicles added yet</p>
              <Button 
                size="sm" 
                onClick={() => setIsAddingVehicle(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Vehicle
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
