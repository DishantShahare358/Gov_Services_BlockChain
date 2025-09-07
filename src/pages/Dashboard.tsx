import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  FileText, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  Download,
  Plus,
  Search,
  Filter,
  Calendar,
  Bell,
  Users,
  Building2,
  Shield,
  TrendingUp,
  AlertTriangle
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import WalletConnect from "@/components/WalletConnect";

interface Application {
  id: string;
  user_id: string;
  license_type: string;
  status: string;
  submission_date: string;
  ipfs_hash?: string;
  blockchain_tx_hash?: string;
  user?: {
    name: string;
    email: string;
  };
}

interface DashboardStats {
  totalApplications: number;
  approved: number;
  processing: number;
  pending: number;
  rejected: number;
}

const Dashboard = () => {
  const { user, role, isOfficer } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("applications");
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalApplications: 0,
    approved: 0,
    processing: 0,
    pending: 0,
    rejected: 0
  });
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string>(role);

  useEffect(() => {
    if (user) {
      setUserRole(role);
      fetchApplications();
    }
  }, [user, role]);

  // Role now comes from AuthContext

  const fetchApplications = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      let query = supabase
        .from('applications')
        .select(`
          *,
          user:user_id(name, email)
        `);

      // If user is officer/admin, show all applications, otherwise show only user's applications
      if (userRole === 'citizen') {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query.order('submission_date', { ascending: false });

      if (error) throw error;

      setApplications(data || []);
      calculateStats(data || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast({
        title: "Error",
        description: "Failed to load applications",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (apps: Application[]) => {
    const stats = {
      totalApplications: apps.length,
      approved: apps.filter(app => app.status === 'approved').length,
      processing: apps.filter(app => app.status === 'processing').length,
      pending: apps.filter(app => app.status === 'pending').length,
      rejected: apps.filter(app => app.status === 'rejected').length
    };
    setStats(stats);
  };

  const updateApplicationStatus = async (applicationId: string, newStatus: string, remarks?: string) => {
    try {
      const { error } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', applicationId);

      if (error) throw error;

      // Add to audit logs
      await supabase
        .from('audit_logs')
        .insert({
          user_id: user?.id,
          action: `Application status updated to ${newStatus}`,
          details: { application_id: applicationId, new_status: newStatus, remarks }
        });

      // Add approval record if approved
      if (newStatus === 'approved') {
        await supabase
          .from('approvals')
          .insert({
            application_id: applicationId,
            department_name: 'Government Department',
            approved_by: user?.id,
            remarks: remarks || 'Application approved'
          });
      }

      toast({
        title: "Success",
        description: `Application status updated to ${newStatus}`,
      });

      fetchApplications(); // Refresh data
    } catch (error) {
      console.error('Error updating application:', error);
      toast({
        title: "Error",
        description: "Failed to update application status",
        variant: "destructive"
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-success text-success-foreground">Approved</Badge>;
      case "processing": 
        return <Badge className="bg-warning text-warning-foreground">Processing</Badge>;
      case "pending":
        return <Badge className="bg-muted text-muted-foreground">Pending</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case "processing":
        return <Clock className="h-4 w-4 text-warning" />;
      case "pending":
        return <Clock className="h-4 w-4 text-muted-foreground" />;
      case "rejected":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getProgressValue = (status: string) => {
    switch (status) {
      case "approved": return 100;
      case "processing": return 75;
      case "pending": return 25;
      case "rejected": return 0;
      default: return 0;
    }
  };

  // isOfficer is provided by AuthContext

  return (
    <div className="min-h-screen bg-background">
      <Header isAuthenticated={true} userRole={role as any} />
      
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4">
          {/* Welcome Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              Welcome back, {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
            </h1>
            <p className="text-muted-foreground">
              {isOfficer ? 'Manage applications and government services' : 'Manage your applications and access government services'}
            </p>
            {isOfficer && (
              <Badge className="mt-2" variant="secondary">
                <Shield className="h-3 w-3 mr-1" />
                {userRole === 'admin' ? 'Administrator' : 'Government Officer'}
              </Badge>
            )}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <Card className="animate-fade-in">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Applications</p>
                    <p className="text-3xl font-bold">{stats.totalApplications}</p>
                  </div>
                  <FileText className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            <Card className="animate-fade-in">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Approved</p>
                    <p className="text-3xl font-bold">{stats.approved}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
            <Card className="animate-fade-in">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Processing</p>
                    <p className="text-3xl font-bold">{stats.processing}</p>
                  </div>
                  <Clock className="h-8 w-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
            <Card className="animate-fade-in">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-3xl font-bold">{stats.pending}</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
            <Card className="animate-fade-in">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Rejected</p>
                    <p className="text-3xl font-bold">{stats.rejected}</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-red-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Wallet Connection */}
          <div className="mb-8">
            <WalletConnect />
          </div>

          {/* Main Content */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <TabsList className="grid w-full sm:w-auto grid-cols-3 lg:grid-cols-5">
                <TabsTrigger value="applications">Applications</TabsTrigger>
                <TabsTrigger value="certificates">Certificates</TabsTrigger>
                <TabsTrigger value="notifications">Notifications</TabsTrigger>
                {isOfficer && <TabsTrigger value="management">Management</TabsTrigger>}
              </TabsList>
              {!isOfficer && (
                <Button variant="government" asChild>
                  <Link to="/services">
                    <Plus className="h-4 w-4 mr-2" />
                    New Application
                  </Link>
                </Button>
              )}
            </div>

            <TabsContent value="applications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{isOfficer ? 'All Applications' : 'My Applications'}</span>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" onClick={fetchApplications}>
                        <Filter className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Search className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                      <p className="mt-2 text-muted-foreground">Loading applications...</p>
                    </div>
                  ) : applications.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Applications Found</h3>
                      <p className="text-muted-foreground mb-4">
                        {isOfficer ? 'No applications are currently in the system' : 'You haven\'t submitted any applications yet'}
                      </p>
                      {!isOfficer && (
                        <Button variant="government" asChild>
                          <Link to="/services">Browse Services</Link>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {applications.map((app, index) => (
                        <Card key={app.id} className="border-l-4 border-l-primary/20 hover:border-l-primary transition-colors animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                          <CardContent className="p-6">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-2">
                                  {getStatusIcon(app.status)}
                                  <h3 className="font-semibold text-lg">{app.license_type}</h3>
                                  {getStatusBadge(app.status)}
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                                  <div>
                                    <span className="font-medium">Application ID:</span>
                                    <p>{app.id.substring(0, 8).toUpperCase()}</p>
                                  </div>
                                  <div>
                                    <span className="font-medium">Department:</span>
                                    <p>N/A</p>
                                  </div>
                                  <div>
                                    <span className="font-medium">Submitted:</span>
                                    <p>{new Date(app.submission_date).toLocaleDateString()}</p>
                                  </div>
                                  <div>
                                    <span className="font-medium">Fees:</span>
                                    <p>N/A</p>
                                  </div>
                                </div>
                                
                                {isOfficer && app.user && (
                                  <div className="mt-3 p-3 bg-muted/30 rounded-lg">
                                    <p className="text-sm">
                                      <strong>Applicant:</strong> {app.user.name} ({app.user.email})
                                    </p>
                                  </div>
                                )}
                                
                                {app.status === "processing" && (
                                  <div className="mt-3">
                                    <div className="flex justify-between text-sm mb-1">
                                      <span>Progress</span>
                                      <span>{getProgressValue(app.status)}%</span>
                                    </div>
                                    <Progress value={getProgressValue(app.status)} className="h-2" />
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex flex-col sm:flex-row gap-2">
                                <Button variant="outline" size="sm">
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </Button>
                                {app.status === "approved" && (
                                  <Button variant="government" size="sm">
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </Button>
                                )}
                                {isOfficer && app.status === "pending" && (
                                  <div className="flex flex-col gap-1">
                                    <Button 
                                      size="sm" 
                                      className="bg-green-600 hover:bg-green-700"
                                      onClick={() => updateApplicationStatus(app.id, 'approved')}
                                    >
                                      <CheckCircle2 className="h-4 w-4 mr-2" />
                                      Approve
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      variant="destructive"
                                      onClick={() => updateApplicationStatus(app.id, 'rejected')}
                                    >
                                      <AlertCircle className="h-4 w-4 mr-2" />
                                      Reject
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="certificates" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Digital Certificates</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Certificates Available</h3>
                    <p className="text-muted-foreground mb-4">
                      Your approved applications will appear here as digital certificates
                    </p>
                    {!isOfficer && (
                      <Button variant="government" asChild>
                        <Link to="/services">Browse Services</Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Recent Notifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <Bell className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Notifications</h3>
                    <p className="text-muted-foreground">
                      You'll receive notifications about your applications here
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {isOfficer && (
              <TabsContent value="management" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Shield className="h-5 w-5 mr-2" />
                      Officer Management Panel
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-3">
                            <Users className="h-8 w-8 text-blue-600" />
                            <div>
                              <p className="font-semibold">User Management</p>
                              <p className="text-sm text-muted-foreground">Manage user accounts and roles</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-3">
                            <Building2 className="h-8 w-8 text-green-600" />
                            <div>
                              <p className="font-semibold">Service Management</p>
                              <p className="text-sm text-muted-foreground">Configure government services</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-3">
                            <TrendingUp className="h-8 w-8 text-purple-600" />
                            <div>
                              <p className="font-semibold">Analytics</p>
                              <p className="text-sm text-muted-foreground">View system analytics and reports</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Dashboard;