import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { doc, updateDoc, serverTimestamp, collection, query, where, onSnapshot, Timestamp } from "firebase/firestore";
import { subscribeAllPendingRequests, acceptRequest, Request as FirestoreRequest, declineRequest } from "@/services/requests";
import { sendNotification } from "@/services/notifications";
import { subscribeMessages, RequestMessage } from "@/services/messages";
import { saveCompletedJob, getWorkerCompletedJobs } from "@/services/completedJobs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import NotificationBell from "@/components/NotificationBell";
import { Chat } from "@/components/Chat";
import { db } from "@/firebase";

// Fix for default marker icons in Leaflet with Webpack
const defaultIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
import { 
  Wrench, 
  MapPin, 
  Clock, 
  CheckCircle, 
  XCircle,
  Navigation,
  Phone,
  Star,
  HardHat,
  Map as MapIcon,
  History
} from "lucide-react";

// Helper type to convert Firestore Timestamp to Date if needed
type TimestampOrDate = Timestamp | Date;

interface BaseRequest {
  id: string;
  requestUserId: string;
  customerName: string;
  customerPhone: string;
  vehicleType: string;
  serviceType: string;
  description?: string;
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  coordinates: [number, number];
  distance: string;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  estimatedPay: string;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled' | 'declined';
  createdAt: TimestampOrDate;
  updatedAt: TimestampOrDate;
  assignedTo?: string;
  declinedBy?: string;
}

type ServiceRequest = BaseRequest;

interface AcceptedJob extends Omit<BaseRequest, 'assignedTo' | 'status'> {
  status: 'accepted' | 'en_route' | 'arrived' | 'started' | 'completed' | 'declined';
  acceptedAt: TimestampOrDate;
  completedAt?: TimestampOrDate;
  mechanicId: string;
  estimatedPay: string;
  coordinates: [number, number];
}

interface PendingRequest extends Omit<BaseRequest, 'status'> {
  status: 'accepted' | 'en_route' | 'arrived' | 'started';
  acceptedAt: TimestampOrDate;
  mechanicId: string;
}

interface CompletedJob {
  id: string;
  customerName: string;
  customerPhone: string;
  vehicleType: string;
  serviceType: string;
  location: string;
  coordinates: [number, number];
  estimatedPay: string;
  acceptedAt: Date;
  completedAt: Date;
  workerId: string;
  requestId: string;
}

interface WorkerDashboardProps {
  // Add any props that are passed to the component here
}

const WorkerDashboard: React.FC<WorkerDashboardProps> = () => {
  const { currentUser, userData, loading } = useAuth();
  const navigate = useNavigate();
  
  console.log('WorkerDashboard rendered', { currentUser, userData, loading });
  
  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }
  
  // Check if user is authenticated
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Please log in to access the worker dashboard</p>
          <Button onClick={() => navigate('/login')}>Go to Login</Button>
        </div>
      </div>
    );
  }
  
  const [activeTab, setActiveTab] = useState<'available' | 'history' | 'accepted' | 'completed' | 'pending'>('available');
  const [availableRequests, setAvailableRequests] = useState<ServiceRequest[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [acceptedJob, setAcceptedJob] = useState<AcceptedJob | null>(null);
  const [completedJobs, setCompletedJobs] = useState<CompletedJob[]>([]);
  const [workerStatus, setWorkerStatus] = useState<'available' | 'busy' | 'offline'>('available');
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([27.7172, 85.3240]);
  const [locationError, setLocationError] = useState<string | null>(null);
  const mapRef = useRef<L.Map>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isChatExpanded, setIsChatExpanded] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapCoords, setMapCoords] = useState<[number, number] | null>(null);
  const [mapAddress, setMapAddress] = useState<string>("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [messages, setMessages] = useState<RequestMessage[]>([]);
  const [sortBy, setSortBy] = useState<'recent' | 'nearest' | 'urgency'>('recent');

  // Helper function to convert Timestamp to Date if needed
  const toDate = (date: TimestampOrDate | undefined | null): Date => {
    if (!date) return new Date(); // Return current date if undefined/null
    return date instanceof Date ? date : date.toDate();
  };

  // Fetch pending requests for the current worker
  useEffect(() => {
    if (!currentUser?.uid) return;

    const q = query(
      collection(db, 'requests'),
      where('assignedTo', '==', currentUser.uid),
      where('status', 'in', ['accepted', 'en_route', 'arrived', 'started'])
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          // Ensure coordinates exist
          coordinates: data.coordinates || [data.location?.lat || 0, data.location?.lng || 0],
          // Ensure customer name exists
          customerName: data.customerName || `User ${data.userId?.substring(0, 6) || 'Unknown'}`,
          // Ensure other required fields
          customerPhone: data.customerPhone || 'Not provided',
          estimatedPay: data.estimatedPay || '$60 - $120',
          distance: data.distance || '0.0 miles',
        } as PendingRequest;
      });
      
      console.log('Loaded pending requests:', requests);
      setPendingRequests(requests);
      
      // If we have an active job, update it
      if (acceptedJob) {
        const updatedJob = requests.find(r => r.id === acceptedJob.id);
        if (updatedJob) {
          console.log('Updating accepted job from Firestore:', updatedJob);
          setAcceptedJob(updatedJob as AcceptedJob);
        }
      } else if (requests.length > 0) {
        // If no accepted job but we have pending requests, set the first one as accepted
        console.log('No accepted job, setting first pending request:', requests[0]);
        const firstJob = requests[0] as AcceptedJob;
        setAcceptedJob(firstJob);
        setWorkerStatus('busy');
      }
    });

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Load worker's completed jobs
  useEffect(() => {
    if (!currentUser?.uid) return;

    const loadCompletedJobs = async () => {
      try {
        const jobs = await getWorkerCompletedJobs(currentUser.uid);
        setCompletedJobs(jobs);
      } catch (error) {
        console.error('Error loading completed jobs:', error);
        toast({
          title: 'Error',
          description: 'Failed to load completed jobs',
          variant: 'destructive',
        });
      }
    };

    loadCompletedJobs();
  }, [currentUser?.uid]);

  // Handle accepting a request
  const handleAcceptRequest = async (requestId: string) => {
    const request = availableRequests.find(r => r.id === requestId);
    if (!request || !currentUser?.uid) {
      console.error('Cannot accept request: missing request or user', { request, currentUser });
      return;
    }
    
    console.log('Accepting request:', requestId, request);
    
    try {
      setIsAccepting(true);
      
      // Accept the request in Firestore
      await acceptRequest(requestId, currentUser.uid);
      console.log('Request accepted in Firestore');
      
      // Notify user
      if (request.requestUserId) {
        try {
          await sendNotification(request.requestUserId, {
            title: 'Request Accepted',
            body: `Your ${request.serviceType} request was accepted by a mechanic.`,
            type: 'request_update',
            data: { requestId },
          });
          console.log('Notification sent');
        } catch (notifError) {
          console.error('Failed to send notification:', notifError);
          // Don't fail the whole operation if notification fails
        }
      }
      
      // Ensure coordinates are valid
      const coordinates: [number, number] = request.coordinates || [
        request.location?.lat || mapCenter[0],
        request.location?.lng || mapCenter[1]
      ];
      
      const newJob: AcceptedJob = {
        ...request,
        coordinates, // Explicitly set coordinates
        customerPhone: request.customerPhone || '+1 (555) 123-4567',
        status: 'accepted',
        mechanicId: currentUser.uid,
        acceptedAt: new Date(),
        updatedAt: new Date(),
      };
      
      console.log('Setting accepted job:', newJob);
      console.log('Job coordinates:', coordinates);
      setAcceptedJob(newJob);
      setWorkerStatus('busy');
      setIsAccepting(false);
      
      // Scroll to top to show the accepted job card
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
      
      toast({
        title: 'Request Accepted! 🎉',
        description: `You've accepted the ${request.serviceType} request. Check the "Current Job" card above to start your journey.`,
        duration: 5000,
      });
    } catch (e) {
      console.error('Failed to accept request:', e);
      setIsAccepting(false);
      toast({
        title: 'Error',
        description: 'Failed to accept the request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Handle declining a request
  const handleDeclineRequest = async (requestId: string) => {
    if (!currentUser?.uid) return;
    
    try {
      setIsLoading(true);
      await declineRequest(requestId, currentUser.uid);
      setAvailableRequests(prev => prev.filter(r => r.id !== requestId));
      
      if (acceptedJob?.id === requestId) {
        setAcceptedJob(null);
        setWorkerStatus('available');
      }
      
      toast({
        title: 'Request Declined',
        description: 'You have declined the service request',
      });
    } catch (error) {
      console.error('Error declining request:', error);
      toast({
        title: 'Error',
        description: 'Failed to decline the request. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle updating job status
  const handleUpdateJobStatus = async (status: AcceptedJob['status']) => {
    if (!acceptedJob || !currentUser?.uid) {
      console.error('Cannot update status: missing job or user', { acceptedJob, currentUser });
      return;
    }

    console.log('Updating job status to:', status, 'for job:', acceptedJob.id);

    try {
      // Update the request status in Firestore
      const requestRef = doc(db, 'requests', acceptedJob.id);
      
      const updateData: any = {
        status: status,
        updatedAt: serverTimestamp(),
        assignedTo: currentUser.uid, // Ensure assignedTo is always set
      };
      
      if (status === 'accepted') {
        updateData.mechanicId = currentUser.uid;
      }
      
      if (status === 'completed') {
        updateData.completedAt = serverTimestamp();
      }
      
      console.log('Updating Firestore with:', updateData);
      await updateDoc(requestRef, updateData);
      console.log('Firestore updated successfully');

      // Update local state for responsiveness
      setAcceptedJob({ ...acceptedJob, status });
      
      // Find the request to get the user ID for notification
      const req = availableRequests.find(r => r.id === acceptedJob.id);
      const requestUserId = req?.requestUserId;
      
      // Notify user about status change
      if (requestUserId) {
        try {
          await sendNotification(requestUserId, {
            title: 'Job Update',
            body: `Mechanic status changed to ${getStatusText(status)}.`,
            type: 'request_update',
            data: { 
              requestId: acceptedJob.id, 
              status,
              mechanicId: currentUser.uid,
              timestamp: new Date().toISOString()
            },
          });
          console.log('Status update notification sent');
        } catch (notifError) {
          console.error('Failed to send status notification:', notifError);
          // Don't fail the whole operation if notification fails
        }
      }

      // Handle completion specific logic
      if (status === 'completed') {
        const completedJobData: Omit<CompletedJob, 'id'> = {
          customerName: acceptedJob.customerName,
          customerPhone: acceptedJob.customerPhone || 'Not provided',
          vehicleType: acceptedJob.vehicleType || 'Unknown',
          serviceType: acceptedJob.serviceType || 'Service',
          location: typeof acceptedJob.location === 'string' ? acceptedJob.location : acceptedJob.location?.address || 'Location not specified',
          coordinates: acceptedJob.coordinates || [0, 0],
          estimatedPay: acceptedJob.estimatedPay || '$0.00',
          acceptedAt: toDate(acceptedJob.acceptedAt),
          completedAt: new Date(),
          workerId: currentUser.uid,
          requestId: acceptedJob.id,
        };

        // Save to completed jobs
        await saveCompletedJob(completedJobData);
        const completed: CompletedJob = { id: acceptedJob.id, ...completedJobData };
        setCompletedJobs(prev => [completed, ...prev]);
        
        // Show success message
        toast({
          title: 'Job Completed',
          description: 'The job has been marked as completed.',
        });
        
        // Reset UI after a short delay
        setTimeout(() => {
          setAcceptedJob(null);
          setWorkerStatus('available');
          setActiveTab('available');
        }, 1000);
      }
      
    } catch (error) {
      console.error('Error updating job status:', error);
      
      // Revert local state on error
      if (acceptedJob) {
        setAcceptedJob({ ...acceptedJob });
      }
      
      // Show detailed error to user
      const errorMessage = error instanceof Error ? error.message : 'Failed to update job status. Please try again.';
      toast({
        title: 'Error Updating Status',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  // Helper function to get status text
  const getStatusText = (status: string) => {
    switch (status) {
      case 'accepted': return 'Accepted';
      case 'en_route': return 'En Route';
      case 'arrived': return 'Arrived at Location';
      case 'started': return 'Service Started';
      case 'completed': return 'Completed';
      case 'declined': return 'Declined';
      default: return status;
    }
  };

  // Load user's location and completed jobs on mount
  useEffect(() => {
    // Load completed jobs
    const loadCompletedJobs = async () => {
      if (currentUser?.uid) {
        try {
          const jobs = await getWorkerCompletedJobs(currentUser.uid, 10);
          setCompletedJobs(jobs);
        } catch (error) {
          console.error('Error loading completed jobs:', error);
          // Fallback to existing completed jobs if any
        }
      }
    };

    loadCompletedJobs();

    // Load user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
          setMapCenter([latitude, longitude]);
          setIsLoading(false);
        },
        (error) => {
          console.error('Error getting location:', error);
          setLocationError('Could not get your location. Using default map view.');
          setIsLoading(false);
        }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser. Using default map view.');
      setIsLoading(false);
      setLocationError('Geolocation is not supported by your browser.');
      updateRequestDistances(mapCenter[0], mapCenter[1]);
    }
  }, []);

  // Subscribe to available (pending) requests in real-time
  useEffect(() => {
    const unsubscribe = subscribeAllPendingRequests((all: FirestoreRequest[]) => {
      const mapped = all.map((r) => {
        const created = (r as any).createdAt?.toDate ? (r as any).createdAt.toDate() : ((r as any).createdAt || new Date());
        const lat = r.location?.lat ?? 0;
        const lng = r.location?.lng ?? 0;
        return {
          id: r.id || `${lat}-${lng}-${Date.now()}`,
          requestUserId: r.userId,
          customerName: r.userId ? `User ${r.userId.slice(0, 6)}` : 'Customer',
          vehicleType: r.vehicleType || 'Vehicle',
          serviceType: r.serviceType,
          location: {
            lat,
            lng,
            address: r.location?.address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`
          },
          coordinates: [lat, lng] as [number, number],
          distance: '—',
          urgency: (r.urgency as ServiceRequest['urgency']) || 'low',
          estimatedPay: '$60 - $120',
          description: r.description || '',
          createdAt: created as Date,
          customerPhone: '',
          status: 'pending' as const,
          updatedAt: new Date(),
        };
      }) as ServiceRequest[];
      // Apply sorting
      const sorted = sortRequests(mapped, sortBy, userLocation);
      setAvailableRequests(sorted);
      if (userLocation) updateRequestDistances(userLocation[0], userLocation[1]);
    });
    return unsubscribe;
  }, [userLocation, sortBy]);

  // Subscribe to messages for selected request
  useEffect(() => {
    if (!detailsOpen || !selectedRequest?.id) return;
    const unsub = subscribeMessages(selectedRequest.id, setMessages, console.error);
    return () => unsub();
  }, [detailsOpen, selectedRequest?.id]);

  // Update distances for available requests based on user's location
  const updateRequestDistances = (lat: number, lng: number) => {
    setAvailableRequests(prevRequests => 
      prevRequests.map(request => {
        // Simple distance calculation (as the crow flies) for demo purposes
        const distance = calculateDistance(
          lat, lng,
          request.coordinates[0], request.coordinates[1]
        );
        return {
          ...request,
          distance: `${distance.toFixed(1)} miles`
        };
      })
    );
  };

  // Calculate distance between two coordinates using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 3958.8; // Earth's radius in miles
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // distances are recalculated elsewhere once data and location load

  const openLocationModal = (request: ServiceRequest) => {
    setMapCoords(request.coordinates);
    setMapAddress(typeof request.location === 'string' ? request.location : request.location?.address || 'Location');
    setMapOpen(true);
  };

  const openDirections = () => {
    if (!acceptedJob) return;
    const dest = `${acceptedJob.coordinates[0]},${acceptedJob.coordinates[1]}`;
    const origin = userLocation ? `${userLocation[0]},${userLocation[1]}` : "";
    const url = origin
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
    window.open(url, '_blank');
  };

  const copyCustomerPhone = async () => {
    if (!acceptedJob?.customerPhone) return;
    const text = acceptedJob.customerPhone;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      toast({ title: 'Copied', description: `Phone ${text} copied to clipboard.` });
    } catch (e) {
      console.error('Copy failed', e);
      toast({ title: 'Copy failed', description: 'Unable to copy phone number.', variant: 'destructive' });
    }
  };

  // Map center based on user's location or accepted job
  useEffect(() => {
    if (acceptedJob) {
      setMapCenter(acceptedJob.coordinates);
    } else if (userLocation) {
      setMapCenter(userLocation);
    }
  }, [acceptedJob, userLocation]);

  const sortRequests = (
    list: ServiceRequest[],
    sort: 'recent' | 'nearest' | 'urgency',
    loc: [number, number] | null
  ) => {
    const copy = [...list];
    if (sort === 'recent') {
      copy.sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
    } else if (sort === 'nearest' && loc) {
      copy.sort((a, b) => (
        calculateDistance(loc[0], loc[1], a.coordinates[0], a.coordinates[1]) -
        calculateDistance(loc[0], loc[1], b.coordinates[0], b.coordinates[1])
      ));
    } else if (sort === 'urgency') {
      const rank: Record<ServiceRequest['urgency'], number> = { emergency: 0, high: 1, medium: 2, low: 3 };
      copy.sort((a, b) => rank[a.urgency] - rank[b.urgency]);
    }
    return copy;
  };

  const openDetails = (req: ServiceRequest) => {
    setSelectedRequest(req);
    setDetailsOpen(true);
  };

  const getUrgencyColor = (urgency: 'emergency' | 'high' | 'medium' | 'low') => {
    switch (urgency) {
      case 'emergency': 
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high': 
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'medium': 
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'low': 
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
      default: 
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <HardHat className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-semibold text-gray-900">RoadGuard Mechanic</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              variant="outline" 
              size="sm" 
              className="flex items-center"
              onClick={() => setWorkerStatus(workerStatus === 'available' ? 'offline' : 'available')}
              disabled={workerStatus === 'busy'}
            >
              <div className={`w-2 h-2 rounded-full mr-2 ${
                workerStatus === 'available' ? 'bg-green-500' : 
                workerStatus === 'busy' ? 'bg-yellow-500' : 'bg-gray-400'
              }`} />
              {workerStatus === 'available' ? 'Online' : workerStatus === 'busy' ? 'Busy' : 'Offline'}
            </Button>
            <div className="flex items-center space-x-2">
              <NotificationBell />
              <Avatar className="h-8 w-8">
                <AvatarImage src={currentUser?.photoURL || ''} alt={currentUser?.displayName || 'User'} />
                <AvatarFallback>
                  {currentUser?.displayName?.charAt(0) || 'M'}
                </AvatarFallback>
              </Avatar>
              <div className="text-sm text-gray-700">
                <div className="font-medium">{currentUser?.displayName || 'Mechanic'}</div>
                <div className="text-xs text-gray-500">{currentUser?.role || 'Mechanic'}</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 flex items-center flex-col space-y-4">
        {/* Active Job */}
        {acceptedJob && (
          <Card className="border-2 border-accent bg-accent/5 w-[800px] shadow-lg">
            <CardHeader className="pb-3 bg-accent/10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-accent" />
                  Current Job - {getStatusText(acceptedJob.status)}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p className="font-medium">{acceptedJob.customerName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="font-medium">{getStatusText(acceptedJob.status)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Service</p>
                  <p className="font-medium">{acceptedJob.serviceType}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Vehicle</p>
                  <p className="font-medium">{acceptedJob.vehicleType}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pay</p>
                  <p className="font-medium text-accent">{acceptedJob.estimatedPay}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                <MapPin className="h-4 w-4" />
                <span>{typeof acceptedJob.location === 'string' ? acceptedJob.location : acceptedJob.location?.address || 'Location'}</span>
              </div>

              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={copyCustomerPhone}>
                  <Phone className="h-4 w-4 mr-2" />
                  Call Customer
                </Button>
                <Button size="sm" variant="outline" onClick={openDirections}>
                  <Navigation className="h-4 w-4 mr-2" />
                  Navigate
                </Button>
              </div>

              {/* Status Update Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {acceptedJob.status === 'accepted' && (
                  <Button onClick={() => handleUpdateJobStatus('en_route')} className="col-span-2">
                    Start Journey
                  </Button>
                )}
                {acceptedJob.status === 'en_route' && (
                  <Button onClick={() => handleUpdateJobStatus('arrived')} className="col-span-2">
                    I've Arrived
                  </Button>
                )}
                {acceptedJob.status === 'arrived' && (
                  <Button onClick={() => handleUpdateJobStatus('started')} className="col-span-2">
                    Start Service
                  </Button>
                )}
                {acceptedJob.status === 'started' && (
                  <Button onClick={() => handleUpdateJobStatus('completed')} className="col-span-2 bg-success hover:bg-success/90">
                    Complete Job
                  </Button>
                )}
              </div>
              
              {/* Chat Section */}
              <div className="border-t pt-4 mt-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-medium">Chat with {acceptedJob.customerName}</h3>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setIsChatExpanded(!isChatExpanded)}
                  >
                    {isChatExpanded ? 'Hide Chat' : 'Show Chat'}
                  </Button>
                </div>
                
                {isChatExpanded && (
                  <div className="border rounded-lg h-64 bg-background">
                    <Chat 
                      requestId={acceptedJob.id}
                      currentUserId={currentUser?.uid || ''}
                      otherUserName={acceptedJob.customerName}
                      className="h-full"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Available Requests / Work History toggle */}
        {!acceptedJob && (
          <div className="space-y-3 w-[800px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button variant={activeTab === 'available' ? 'default' : 'outline'} size="sm" onClick={() => setActiveTab('available')}>Available</Button>
                <Button variant={activeTab === 'history' ? 'default' : 'outline'} size="sm" onClick={() => setActiveTab('history')}>History</Button>
              </div>
              {activeTab === 'available' && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Sort by</span>
                  <select
                    className="border rounded px-2 py-1 text-sm"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                  >
                    <option value="recent">Most Recent</option>
                    <option value="nearest">Nearest</option>
                    <option value="urgency">Urgency</option>
                  </select>
                </div>
              )}
            </div>
            {activeTab === 'available' && (availableRequests.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <MapPin className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                  <h3 className="font-medium mb-2">No available requests</h3>
                  <p className="text-sm text-muted-foreground">
                    Check back later for new service requests in your area.
                  </p>
                </CardContent>
              </Card>
            ) : (
              availableRequests.map((request) => (
                <Card key={request.id} className="shadow-sm cursor-pointer" onClick={() => openDetails(request)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-medium">{request.serviceType}</h3>
                        <p className="text-sm text-muted-foreground">
                          {request.vehicleType} • {request.customerName}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge className={getUrgencyColor(request.urgency)}>
                          {request.urgency.toUpperCase()}
                        </Badge>
                        <p className="text-sm font-medium text-accent mt-1">{request.estimatedPay}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                      <MapPin className="h-4 w-4" />
                      <span>{typeof request.location === 'string' ? request.location : request.location?.address || 'Location'} • {request.distance} away</span>
                    </div>

                    {request.description && (
                      <p className="text-sm bg-muted/50 p-2 rounded mb-3">{request.description}</p>
                    )}

                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {Math.floor((Date.now() - toDate(request.createdAt).getTime()) / 60000)} min ago
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); openLocationModal(request); }}
                      >
                        View Location
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={(e) => { e.stopPropagation(); handleDeclineRequest(request.id); }}
                        className="flex-1"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Decline
                      </Button>
                      <Button 
                        onClick={(e) => { e.stopPropagation(); handleAcceptRequest(request.id); }}
                        className="flex-1 bg-success hover:bg-success/90"
                        disabled={isAccepting}
                      >
                        {isAccepting ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                            Accepting...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Accept Job
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            ))}

            {activeTab === 'history' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Completed Jobs</h3>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={async () => {
                      if (currentUser?.uid) {
                        try {
                          const jobs = await getWorkerCompletedJobs(currentUser.uid, 10);
                          setCompletedJobs(jobs);
                          toast({
                            title: 'Refreshed',
                            description: 'Completed jobs list has been updated.',
                          });
                        } catch (error) {
                          console.error('Error refreshing jobs:', error);
                          toast({
                            title: 'Error',
                            description: 'Failed to refresh completed jobs.',
                            variant: 'destructive',
                          });
                        }
                      }
                    }}
                  >
                    Refresh
                  </Button>
                </div>
                
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : completedJobs.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <History className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                      <h4 className="font-medium text-lg">No completed jobs yet</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Jobs you complete will appear here.
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => setActiveTab('available')}
                      >
                        Find Available Jobs
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {completedJobs.map((job) => (
                      <Card key={job.id} className="hover:bg-accent/50 transition-colors">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium flex items-center gap-2">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  Completed
                                </span>
                                <span>{job.serviceType}</span>
                              </div>
                              <div className="text-sm text-muted-foreground mt-1">
                                {job.customerName} • {job.vehicleType}
                              </div>
                              <div className="text-sm mt-1">
                                <MapPin className="inline h-3.5 w-3.5 mr-1 text-muted-foreground" />
                                {job.location}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm text-muted-foreground">
                                {format(toDate(job.completedAt), 'MMM d, yyyy')}
                              </div>
                              <div className="text-sm font-medium mt-1">
                                {job.estimatedPay}
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                {format(toDate(job.completedAt), 'h:mm a')}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Map Component */}
        <Card className="overflow-hidden w-full max-w-4xl">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base flex items-center gap-2">
                <MapIcon className="h-5 w-5" />
                {acceptedJob ? 'Active Job Location' : 'Available Jobs Near You'}
              </CardTitle>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  if (userLocation) {
                    setMapCenter(userLocation);
                    mapRef.current?.flyTo(userLocation, 13);
                  }
                }}
                disabled={!userLocation}
              >
                <Navigation className="h-4 w-4 mr-2" />
                My Location
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 h-80 relative">
            <MapContainer 
              center={mapCenter} 
              zoom={13} 
              style={{ height: '100%', width: '100%' }}
              ref={mapRef}
              className="z-0"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              
              {/* User Location Marker */}
              {userLocation && (
                <Marker position={userLocation} icon={userIcon}>
                  <Popup>Your Location</Popup>
                </Marker>
              )}
              
              {/* Request or Job Marker */}
              {acceptedJob && acceptedJob.coordinates ? (
                <Marker position={acceptedJob.coordinates} icon={defaultIcon}>
                  <Popup>
                    <div className="font-medium">{acceptedJob.serviceType}</div>
                    <div className="text-sm">{acceptedJob.customerName}</div>
                    <div className="text-xs text-gray-500">{typeof acceptedJob.location === 'string' ? acceptedJob.location : acceptedJob.location?.address || 'Location'}</div>
                  </Popup>
                </Marker>
              ) : !acceptedJob ? (
                availableRequests.map((request) => (
                  <Marker key={request.id} position={request.coordinates} icon={defaultIcon}>
                    <Popup>
                      <div className="font-medium">{request.serviceType}</div>
                      <div className="text-sm">{request.customerName}</div>
                      <div className="text-xs text-gray-500">{request.distance} away</div>
                      <Button 
                        size="sm" 
                        className="mt-2 w-full"
                        onClick={() => handleAcceptRequest(request.id)}
                      >
                        Accept Job
                      </Button>
                    </Popup>
                  </Marker>
                ))
              ) : null}
            </MapContainer>
            
            {locationError && (
              <div className="absolute bottom-2 left-2 right-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-2 rounded">
                {locationError}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Offline Status */}
        {workerStatus === 'offline' && (
          <Card className="border-muted">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                <Wrench className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium mb-2">You're offline</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Go online to start receiving service requests.
              </p>
              <Button onClick={() => setWorkerStatus('available')}>
                Go Online
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
      {/* Location Modal */}
      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="max-w-2xl p-0">
          <DialogHeader className="px-6 pt-4">
            <DialogTitle>Request Location</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-4 text-sm text-muted-foreground">{mapAddress}</div>
          <div className="h-[420px] w-full">
            {mapCoords && (
              <MapContainer 
                center={mapCoords} 
                zoom={14} 
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <Marker position={mapCoords} icon={defaultIcon}>
                  <Popup>{mapAddress || 'Request Location'}</Popup>
                </Marker>
              </MapContainer>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {/* Request Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">Service</div>
                <div className="font-medium">{selectedRequest.serviceType}</div>
                <div className="text-sm text-muted-foreground">Vehicle</div>
                <div>{selectedRequest.vehicleType}</div>
                <div className="text-sm text-muted-foreground">Location</div>
                <div>{typeof selectedRequest.location === 'string' ? selectedRequest.location : selectedRequest.location?.address || 'Location'}</div>
                {selectedRequest.description && (
                  <div>
                    <div className="text-sm text-muted-foreground">Description</div>
                    <div className="text-sm bg-muted/50 p-2 rounded">{selectedRequest.description}</div>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">Messages</div>
                <div className="h-48 overflow-auto rounded border p-2 space-y-2 bg-background">
                  {messages.length === 0 ? (
                    <div className="text-sm text-muted-foreground">No messages yet</div>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="text-sm">
                        <div className="font-medium">{m.fromUserId === currentUser?.uid ? 'You' : 'User'}</div>
                        <div className="">{m.body}</div>
                        <div className="text-xs text-muted-foreground">
                          {m.createdAt?.toDate ? m.createdAt.toDate().toLocaleString() : ''}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default WorkerDashboard;