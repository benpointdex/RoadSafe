import { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Chat } from "@/components/Chat";
import Map from "@/components/Map";
import ServiceRequestForm from "@/components/ServiceRequestForm";
import { MapPin, Zap, Clock, CheckCircle, AlertTriangle, History, RefreshCw } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { createRequest, Request as RequestType } from "@/services/requests";
import { subscribeMessages, RequestMessage } from "@/services/messages";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { db } from "@/firebase";
import { collection, query, where, orderBy, onSnapshot, getDocs } from "firebase/firestore";

type Request = RequestType;

const Dashboard = () => {
  const { currentUser, signOut } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<Request[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);
  const [isRequestFormOpen, setIsRequestFormOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [formSubmission, setFormSubmission] = useState<any>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [messages, setMessages] = useState<RequestMessage[]>([]);
  const [requestFilter, setRequestFilter] = useState<'active' | 'history' | 'all'>('active');

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { text: string; variant: string }> = {
      'pending': { text: 'Pending', variant: 'bg-yellow-100 text-yellow-800' },
      'accepted': { text: 'Accepted', variant: 'bg-blue-100 text-blue-800' },
      'en_route': { text: 'En Route', variant: 'bg-indigo-100 text-indigo-800' },
      'arrived': { text: 'Arrived', variant: 'bg-purple-100 text-purple-800' },
      'started': { text: 'In Progress', variant: 'bg-cyan-100 text-cyan-800' },
      'completed': { text: 'Completed', variant: 'bg-green-100 text-green-800' },
      'cancelled': { text: 'Cancelled', variant: 'bg-red-100 text-red-800' },
    };

    const statusInfo = statusMap[status] || { text: status, variant: 'bg-gray-100 text-gray-800' };
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.variant}`}>
        {statusInfo.text}
      </span>
    );
  };

  // Set up real-time request updates
  useEffect(() => {
    if (!currentUser?.uid) {
      console.log("No current user, skipping listener setup");
      return;
    }
    
    console.log("Setting up real-time listener for user:", currentUser.uid);
    setIsLoadingRequests(true);
    
    const q = query(
      collection(db, 'requests'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        try {
          console.log("Received request update, docs:", snapshot.docs.length);
          const updatedRequests = snapshot.docs.map(doc => {
            const data = doc.data();
            console.log(`[REALTIME] Request ${doc.id} - Status: ${data.status}, UpdatedAt:`, data.updatedAt);
            return {
              id: doc.id,
              ...data,
              // Ensure all required fields have defaults
              status: data.status || 'pending',
              location: data.location || { lat: 0, lng: 0, address: 'Unknown location' },
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt || new Date()),
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : (data.updatedAt || new Date()),
            } as Request;
          });
          
          console.log("Updated requests count:", updatedRequests.length);
          
          // Check for status changes to completed
          updatedRequests.forEach(updatedReq => {
            const oldReq = requests.find(r => r.id === updatedReq.id);
            if (oldReq && oldReq.status !== 'completed' && updatedReq.status === 'completed') {
              console.log('Request marked as completed:', updatedReq.id);
              toast({
                title: "Job Completed!",
                description: `Your ${updatedReq.serviceType} request has been completed. Check the history tab for details.`,
                duration: 5000,
              });
            }
          });
          
          setRequests(updatedRequests);
          setIsLoadingRequests(false);
          
          // Update selected request if it exists in the new data
          if (selectedRequest?.id) {
            const updatedRequest = updatedRequests.find(r => r.id === selectedRequest.id);
            if (updatedRequest) {
              console.log(`Updating selected request ${selectedRequest.id} status from ${selectedRequest.status} to ${updatedRequest.status}`);
              setSelectedRequest(updatedRequest);
            }
          }
        } catch (error) {
          console.error("Error processing request data:", error);
          setIsLoadingRequests(false);
        }
      },
      (error) => {
        console.error("Error listening to requests:", error);
        setIsLoadingRequests(false);
        toast({
          title: "Connection Error",
          description: "There was an issue updating your requests. Some updates may not be reflected in real-time.",
          variant: "destructive",
        });
      }
    );
    
    return () => {
      console.log("Cleaning up request listener");
      unsubscribe();
    };
  }, [currentUser?.uid, selectedRequest?.id]);

  // Get user location
  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`
          );
          const data = await response.json();
          const address = data.display_name || "Current location";
          setUserLocation({ lat: latitude, lng: longitude, address });
          localStorage.setItem("userLocation", JSON.stringify({ lat: latitude, lng: longitude, address }));
        } catch (err) {
          console.error("Error getting address:", err);
          setUserLocation({ lat: latitude, lng: longitude, address: "Current location" });
        } finally {
          setIsLoading(false);
        }
      },
      (error) => {
        console.error("Error getting location:", error);
        setLocationError("Unable to retrieve your location. Please enable location services and retry.");
        setIsLoading(false);
      }
    );
  }, []);

  // Initialize data and location
  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
        // Only get location, real-time updates will handle requests
        await getLocation();
      } catch (error) {
        console.error('Initialization error:', error);
        toast({
          title: "Error",
          description: "Failed to initialize dashboard",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    init();
  }, [getLocation]);

  // Submit request
  const handleRequestSubmit = async (formData: any) => {
    if (!currentUser) {
      toast({
        title: "Error",
        description: "You must be logged in to submit a request.",
        variant: "destructive",
      });
      return;
    }

    if (!userLocation) {
      toast({
        title: "Location Error",
        description: "Determining your location. Please wait...",
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const newRequest = {
        userId: currentUser.uid,
        serviceType: formData.serviceType,
        vehicleType: formData.vehicleType,
        description: formData.description || "",
        urgency: formData.urgency || "normal",
        status: "pending" as const,
        location: {
          lat: userLocation.lat,
          lng: userLocation.lng,
          address: userLocation.address || 'Current location'
        },
        // Let Firestore set the timestamps
      };

      // Create the request in the database
      // The real-time listener will update the UI automatically
      await createRequest(newRequest);
      
      // Show success message
      toast({ 
        title: "Request Submitted", 
        description: "Your service request has been submitted successfully!" 
      });
      
      // Close the form
      setIsRequestFormOpen(false);
      
    } catch (err) {
      console.error("Error submitting request:", err);
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to submit your request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle request details
  const toggleDetails = (request: Request) => {
    setSelectedRequest(request);
    setDetailsOpen(true);
  };

  // Format date
  const formatCreatedAt = (ts: any) => {
    if (!ts) return "Unknown";
    const date = ts.toDate ? ts.toDate() : ts;
    return `Submitted ${formatDistanceToNow(date, { addSuffix: true })}`;
  };

  // Handle request click
  const handleRequestClick = (request: Request) => {
    setSelectedRequest(request);
    setDetailsOpen(true);
  };

  // Handle request success
  const handleRequestSuccess = () => {
    setIsRequestFormOpen(false);
  };

  // Map markers with proper typing and error handling
  const mapMarkers = useMemo(() => {
    const markers: Array<{
      id: string;
      position: [number, number];
      type: 'user' | 'worker' | 'request';
      title?: string;
      popup?: string;
    }> = [];

    try {
      // Add workers (service providers)
      const workers = [
        { id: "worker-1", pos: [30.7061236, 76.7246507], title: "Car Repair Market", rating: 4.6 },
        { id: "worker-2", pos: [30.710029, 76.806768], title: "GoMechanic - Car World Automotive", rating: 4.7 },
        { id: "worker-3", pos: [30.7268679, 76.7498934], title: "Balaji Autos", rating: 4.5 },
        { id: "worker-4", pos: [30.7249401, 76.7778609], title: "Javed Bike Point", rating: 4.4 },
        { id: "worker-5", pos: [30.685106, 76.760723], title: "Dhillon Service Station", rating: 4.6 },
      ];

      workers.forEach((w) => {
        if (Array.isArray(w.pos) && w.pos.length === 2) {
          markers.push({
            id: w.id,
            position: [w.pos[0], w.pos[1]] as [number, number],
            type: 'worker',
            title: w.title,
            popup: `${w.title}<br/>Available for service<br/>Rating: ${w.rating}/5`,
          });
        }
      });

      // Add service requests with error handling
      if (Array.isArray(requests)) {
        requests.forEach((req, i) => {
          try {
            if (req?.location?.lat && req?.location?.lng) {
              markers.push({
                id: `req-${req.id || i}`,
                position: [
                  parseFloat(req.location.lat.toString()),
                  parseFloat(req.location.lng.toString())
                ] as [number, number],
                type: 'request',
                title: `Request #${i + 1}`,
                popup: `
                  <div class="p-2">
                    <h4 class="font-semibold">${req.serviceType || 'Service Request'}</h4>
                    <p class="text-sm">${req.location.address || 'No address provided'}</p>
                    <div class="mt-1">
                      <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        ${req.status || 'pending'}
                      </span>
                    </div>
                    ${req.description ? `<p class="mt-2 text-sm">${req.description}</p>` : ''}
                  </div>
                `,
              });
            }
          } catch (err) {
            console.error('Error processing request:', req, err);
          }
        });
      }

      // Add user location if available
      if (userLocation?.lat && userLocation?.lng) {
        markers.push({
          id: 'user',
          position: [
            parseFloat(userLocation.lat.toString()),
            parseFloat(userLocation.lng.toString())
          ] as [number, number],
          type: 'user',
          title: 'Your Location',
          popup: `<div class="p-2">
            <h4 class="font-semibold">Your Location</h4>
            <p class="text-sm">${userLocation.address || 'Current location'}</p>
          </div>`,
        });
      }
    } catch (error) {
      console.error('Error creating map markers:', error);
      toast({
        title: "Map Error",
        description: "Failed to load map markers. Please refresh the page.",
        variant: "destructive",
      });
    }

    return markers;
  }, [requests, userLocation]);
  
  // Filter requests based on current filter
  const filteredRequests = useMemo(() => {
    if (!Array.isArray(requests)) return [];
    
    return requests.filter(request => {
      if (requestFilter === 'active') {
        return !['completed', 'cancelled'].includes(request.status);
      } else if (requestFilter === 'history') {
        return ['completed', 'cancelled'].includes(request.status);
      }
      return true; // 'all' filter
    });
  }, [requests, requestFilter]);

  // Set initial map center based on user location or default
  const mapCenter = useMemo(() => {
    return userLocation ? [userLocation.lat, userLocation.lng] as [number, number] : [30.7333, 76.7794] as [number, number]; // Default to Chandigarh
  }, [userLocation]);

  return (
    <div className="min-h-screen w-full bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-xl font-semibold">RoadGuard</h1>
          <div className="flex items-center space-x-2">
            <div className="flex items-center gap-2">
              <Button 
                variant={requestFilter === 'active' ? 'default' : 'outline'}
                size="sm" 
                onClick={() => setRequestFilter('active')}
                className="relative"
              >
                Active
                {requests.filter(r => !['completed', 'cancelled'].includes(r.status)).length > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                    {requests.filter(r => !['completed', 'cancelled'].includes(r.status)).length}
                  </span>
                )}
              </Button>
              <Button 
                variant={requestFilter === 'history' ? 'default' : 'outline'}
                size="sm" 
                onClick={() => setRequestFilter('history')}
                className="relative"
              >
                History
                {requests.filter(r => ['completed', 'cancelled'].includes(r.status)).length > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-green-600 rounded-full">
                    {requests.filter(r => ['completed', 'cancelled'].includes(r.status)).length}
                  </span>
                )}
              </Button>
              <Button 
                variant={requestFilter === 'all' ? 'default' : 'outline'}
                size="sm" 
                onClick={() => setRequestFilter('all')}
                className="relative"
              >
                All
                {requests.length > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-gray-600 rounded-full">
                    {requests.length}
                  </span>
                )}
              </Button>
            </div>
            <Button 
              variant="default" 
              size="sm" 
              onClick={() => setIsRequestFormOpen(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Zap className="h-4 w-4 mr-2" />
              Request Help
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Request List */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold mb-4">Your Requests</h2>
              
              {isLoadingRequests ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="p-3 border rounded-lg animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No {requestFilter} requests found.</p>
                  <Button 
                    variant="link" 
                    className="mt-2"
                    onClick={() => setIsRequestFormOpen(true)}
                  >
                    Create your first request
                  </Button>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                  {filteredRequests.map((request, index) => (
                    <div 
                      key={request.id || index}
                      className={`p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedRequest?.id === request.id ? 'border-blue-500 bg-blue-50' : ''
                      } ${
                        request.status === 'completed' ? 'border-green-500 bg-green-50' : ''
                      }`}
                      onClick={() => handleRequestClick(request)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-medium text-sm">
                            {request.serviceType || 'Service Request'}
                          </h3>
                          <div className="mt-1">
                            {getStatusBadge(request.status || 'pending')}
                          </div>
                          <p className="text-xs text-gray-600 mt-1">
                            {request.location?.address || 'No address provided'}
                          </p>
                        </div>
                        <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                          {request.createdAt ? (
                            formatDistanceToNow(
                              request.createdAt instanceof Date 
                                ? request.createdAt 
                                : (request.createdAt.toDate ? request.createdAt.toDate() : new Date(request.createdAt.seconds * 1000)),
                              { addSuffix: true }
                            )
                          ) : 'Just now'}
                        </span>
                      </div>
                      {request.description && (
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {request.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="h-[600px] w-full">
                {isLoading ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center">
                      <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Loading map...</p>
                    </div>
                  </div>
                ) : locationError ? (
                  <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                    <AlertTriangle className="h-12 w-12 text-yellow-500 mb-4" />
                    <h3 className="text-lg font-medium mb-2">Location Access Required</h3>
                    <p className="text-muted-foreground mb-4">
                      {locationError} Please enable location services to see nearby service providers.
                    </p>
                    <Button onClick={getLocation}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Try Again
                    </Button>
                  </div>
                ) : (
                  <Map 
                    markers={mapMarkers}
                    center={mapCenter}
                    zoom={14}
                    onLocationSelect={(lat, lng) => {
                      // Handle location selection if needed
                      console.log('Selected location:', { lat, lng });
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Request Button */}
      <div className="fixed bottom-6 right-6 z-10">
        <Button
          size="lg"
          className="rounded-full h-14 w-14 p-0 shadow-lg"
          onClick={() => setIsRequestFormOpen(true)}
        >
          <Zap className="h-6 w-6" />
        </Button>
      </div>

      {/* Request Form */}
      <Dialog open={isRequestFormOpen} onOpenChange={setIsRequestFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Request Roadside Assistance</DialogTitle>
          </DialogHeader>
          <ServiceRequestForm
            selectedLocation={userLocation || { lat: 0, lng: 0 }}
            onSuccess={async (requestData) => {
              try {
                if (!currentUser || !userLocation) return;
                
                const newRequest = {
                  userId: currentUser.uid,
                  serviceType: requestData.serviceType,
                  vehicleType: requestData.vehicleType,
                  description: requestData.description,
                  urgency: requestData.urgency,
                  status: 'pending' as const,
                  location: {
                    lat: userLocation.lat,
                    lng: userLocation.lng,
                    address: userLocation.address || 'Current location'
                  },
                  // Let Firestore set the timestamps
                };

                await createRequest(newRequest);
                toast({
                  title: "Request Submitted",
                  description: "Your service request has been created successfully!"
                });
                setIsRequestFormOpen(false);
              } catch (error) {
                console.error("Error creating request:", error);
                toast({
                  title: "Error",
                  description: "Failed to create service request. Please try again.",
                  variant: "destructive"
                });
              }
            }}
            onCancel={() => setIsRequestFormOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Request Details Sheet */}
      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent className="w-full sm:max-w-md">
          {selectedRequest && (
            <div className="h-full flex flex-col">
              <SheetHeader>
                <SheetTitle>Request Details</SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto py-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Location</span>
                    </div>
                    <p className="text-sm pl-6">{selectedRequest.location?.address || 'No address provided'}</p>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Requested</span>
                    </div>
                    <p className="text-sm pl-6">
                      {selectedRequest.createdAt ? (
                        formatDistanceToNow(
                          selectedRequest.createdAt instanceof Date
                            ? selectedRequest.createdAt
                            : (selectedRequest.createdAt.toDate 
                                ? selectedRequest.createdAt.toDate() 
                                : new Date(selectedRequest.createdAt.seconds * 1000)),
                          { addSuffix: true }
                        )
                      ) : 'Just now'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Status</span>
                    </div>
                    <div className="pl-6">
                      {getStatusBadge(selectedRequest.status)}
                    </div>
                  </div>

                  {selectedRequest.description && (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">Description</span>
                      </div>
                      <p className="text-sm pl-6 bg-muted/50 p-3 rounded-md">
                        {selectedRequest.description}
                      </p>
                    </div>
                  )}

                  {(selectedRequest.status === 'accepted' || selectedRequest.status === 'en_route' || selectedRequest.status === 'started') && selectedRequest.assignedTo && (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium">Assigned To</span>
                      </div>
                      <div className="pl-6">
                        <div className="flex items-center space-x-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>
                              M
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">Service Provider</p>
                            <p className="text-xs text-muted-foreground">Mechanic ID: {selectedRequest.assignedTo.substring(0, 8)}...</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Chat Section */}
              {selectedRequest.assignedTo && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium mb-3">Messages</h4>
                  <Chat 
                    requestId={selectedRequest.id} 
                    currentUserId={currentUser?.uid || ''}
                    otherUserName="Service Provider"
                  />
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
        
    </div>
  );
};

export default Dashboard;
