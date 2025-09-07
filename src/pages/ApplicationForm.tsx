import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  FileText, 
  Upload, 
  CreditCard, 
  Shield, 
  CheckCircle2, 
  AlertTriangle,
  Clock,
  Building2,
  Car,
  UtensilsCrossed,
  Home,
  Users,
  ArrowLeft,
  ArrowRight,
  Loader2,
  X,
  File,
  Lock,
  CheckCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Service {
  id: string;
  title: string;
  description: string;
  category: string;
  department: string;
  fees: string;
  processing_time: string;
  required_documents: string[];
  is_active: boolean;
}

const ApplicationForm = () => {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [uploadedFiles, setUploadedFiles] = useState<{ [key: string]: { file: File, url?: string } }>({});
  const [uploadingFiles, setUploadingFiles] = useState<{ [key: string]: boolean }>({});
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [submittedApplicationId, setSubmittedApplicationId] = useState<string>('');
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      setAuthChecking(true);
      
      // Check if user is authenticated
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please log in to access the application form",
          variant: "destructive"
        });
        setAuthChecking(false);
        navigate('/login');
        return;
      }

      // If authenticated, fetch service details
      if (serviceId) {
        await fetchServiceDetails();
      }
      
      setAuthChecking(false);
    };

    checkAuthAndFetch();
  }, [serviceId, user, navigate]);

  const fetchServiceDetails = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('id', serviceId)
        .eq('is_active', true)
        .single();

      if (error) throw error;
      setService(data);
    } catch (error) {
      console.error('Error fetching service details:', error);
      toast({
        title: "Error",
        description: "Failed to load service details",
        variant: "destructive"
      });
      navigate('/services');
    } finally {
      setLoading(false);
    }
  };

  const getServiceIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'business':
        return Building2;
      case 'vehicle':
        return Car;
      case 'food':
        return UtensilsCrossed;
      case 'property':
        return Home;
      case 'legal':
        return FileText;
      default:
        return FileText;
    }
  };

  const getServiceSteps = (category: string) => {
    switch (category.toLowerCase()) {
      case 'business':
        return ["Basic Information", "Business Details", "Document Upload", "Payment", "Review & Submit"];
      case 'vehicle':
        return ["Personal Details", "Vehicle Information", "Document Upload", "Payment", "Review & Submit"];
      case 'food':
        return ["Applicant Details", "Business Information", "Food Category", "Document Upload", "Payment", "Review & Submit"];
      case 'property':
        return ["Owner Details", "Plot Information", "Construction Plans", "Document Upload", "Payment", "Review & Submit"];
      case 'legal':
        return ["Personal Details", "Income Information", "Document Upload", "Payment", "Review & Submit"];
      default:
        return ["Basic Information", "Document Upload", "Payment", "Review & Submit"];
    }
  };

  const totalSteps = service ? getServiceSteps(service.category).length : 5;

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const isStepValid = (stepNumber: number): boolean => {
    if (!service) return false;
    switch (stepNumber) {
      case 1:
        return Boolean(formData.fullName && formData.phone && formData.email && formData.aadhaar && formData.address);
      case 2:
        if (service.category === 'vehicle') {
          return Boolean(formData.vehicleType && formData.vehicleNumber && formData.engineNumber && formData.chassisNumber);
        }
        if (service.category === 'business') {
          return Boolean(formData.businessName && formData.businessType && formData.panNumber);
        }
        // generic additional info
        return Boolean(formData.purpose);
      case 3:
        // all required docs uploaded
        const required = (service.required_documents || []).map((d) => d.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase());
        return required.every((key) => Boolean(uploadedFiles[key]));
      case 4:
        return paymentCompleted; // payment modal must confirm
      default:
        return true;
    }
  };

  const handleNext = () => {
    // Check authentication before proceeding
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to continue with your application",
        variant: "destructive"
      });
      navigate('/login');
      return;
    }

    if (!isStepValid(currentStep)) {
      toast({
        title: 'Missing information',
        description: 'Please complete all required fields before continuing.',
        variant: 'destructive'
      });
      return;
    }
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    // Check if user is authenticated
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to submit your application",
        variant: "destructive"
      });
      
      // Redirect to login page after a short delay
      setTimeout(() => {
        navigate('/login');
      }, 2000);
      return;
    }

    if (!service) {
      toast({
        title: "Error",
        description: "Service information is missing",
        variant: "destructive"
      });
      return;
    }

    // Basic validation
    if (!formData.fullName || !formData.email || !formData.phone) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      console.log('Submitting application...', { user: user.id, service: service.id, formData });
      
      // Create application record
      const { data: application, error: appError } = await supabase
        .from('applications')
        .insert({
          user_id: user.id,
          license_type: service.title,
          status: 'pending',
          submission_date: new Date().toISOString(),
          service_id: service.id,
          application_data: formData
        })
        .select()
        .single();

      console.log('Application creation result:', { application, appError });
      if (appError) {
        console.error('Application creation error:', appError);
        throw appError;
      }

      // Create audit log
      const { error: auditError } = await supabase
        .from('audit_logs')
        .insert({
          user_id: user.id,
          action: 'application_submitted',
          details: {
            application_id: application.id, 
            service_id: service.id,
            service_title: service.title 
          }
        });

      if (auditError) {
        console.error('Audit log error:', auditError);
      }

      console.log('Application submitted successfully:', application.id);
    
      // Store application ID and show success modal
      setSubmittedApplicationId(application.id);
      setShowSuccessModal(true);
      
      // Show toast notification
    toast({
      title: "Application Submitted Successfully!",
        description: `Your application ID is: ${application.id.substring(0, 8).toUpperCase()}`,
      });
    } catch (error: any) {
      console.error('Error submitting application:', error);
      toast({
        title: "Error",
        description: `Failed to submit application: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (docType: string, file: File) => {
    if (!user || !service) return;

    setUploadingFiles(prev => ({ ...prev, [docType]: true }));

    try {
      // Create a unique file name
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${service.id}/${docType}_${Date.now()}.${fileExt}`;

      // Upload file to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file);

      if (uploadError) {
        console.error('File upload error:', uploadError);
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(fileName);

      // Store file info in state
      setUploadedFiles(prev => ({ ...prev, [docType]: { file, url: urlData.publicUrl } }));

      toast({
        title: "File Uploaded Successfully!",
        description: `${file.name} has been uploaded.`,
      });

    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Upload Failed",
        description: `Failed to upload ${file.name}. Please try again.`,
        variant: "destructive"
      });
    } finally {
      setUploadingFiles(prev => ({ ...prev, [docType]: false }));
    }
  };

  const handleFileSelect = (docType: string, event: React.ChangeEvent<HTMLInputElement>) => {
    // Check authentication before file upload
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to upload documents",
        variant: "destructive"
      });
      navigate('/login');
      return;
    }

    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload PDF, JPG, or PNG files only.",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please upload files smaller than 5MB.",
        variant: "destructive"
      });
      return;
    }

    handleFileUpload(docType, file);
  };

  const removeFile = (docType: string) => {
    setUploadedFiles(prev => {
      const newFiles = { ...prev };
      delete newFiles[docType];
      return newFiles;
    });
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    navigate('/dashboard');
  };

  if (loading || authChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-lg font-medium">
                {authChecking ? "Checking authentication..." : "Loading application form..."}
              </p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-8 pb-20">
          <div className="container mx-auto px-4">
            <div className="text-center py-12">
              <AlertTriangle className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Service Not Found</h3>
              <p className="text-muted-foreground mb-4">The requested service could not be found.</p>
              <Button variant="government" onClick={() => navigate('/services')}>
                Back to Services
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const IconComponent = getServiceIcon(service.category);
  const steps = getServiceSteps(service.category);

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Personal/Business Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fullName">Full Name *</Label>
                <Input
                  id="fullName"
                  placeholder="Enter full name"
                  value={formData.fullName || ""}
                  onChange={(e) => handleInputChange("fullName", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  placeholder="+91-XXXXXXXXXX"
                  value={formData.phone || ""}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="email@example.com"
                  value={formData.email || ""}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="aadhaar">Aadhaar Number *</Label>
                <Input
                  id="aadhaar"
                  placeholder="XXXX-XXXX-XXXX"
                  value={formData.aadhaar || ""}
                  onChange={(e) => handleInputChange("aadhaar", e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="address">Complete Address *</Label>
              <Textarea
                id="address"
                placeholder="Enter complete address with pincode"
                value={formData.address || ""}
                onChange={(e) => handleInputChange("address", e.target.value)}
              />
            </div>
          </div>
        );

      case 2:
        if (service.category === "vehicle") {
          return (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Vehicle Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="vehicleType">Vehicle Type *</Label>
                  <Select onValueChange={(value) => handleInputChange("vehicleType", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select vehicle type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="two-wheeler">Two Wheeler</SelectItem>
                      <SelectItem value="four-wheeler">Four Wheeler</SelectItem>
                      <SelectItem value="commercial">Commercial Vehicle</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="vehicleNumber">Vehicle Number *</Label>
                  <Input
                    id="vehicleNumber"
                    placeholder="Enter vehicle number"
                    value={formData.vehicleNumber || ""}
                    onChange={(e) => handleInputChange("vehicleNumber", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="engineNumber">Engine Number *</Label>
                  <Input
                    id="engineNumber"
                    placeholder="Enter engine number"
                    value={formData.engineNumber || ""}
                    onChange={(e) => handleInputChange("engineNumber", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="chassisNumber">Chassis Number *</Label>
                  <Input
                    id="chassisNumber"
                    placeholder="Enter chassis number"
                    value={formData.chassisNumber || ""}
                    onChange={(e) => handleInputChange("chassisNumber", e.target.value)}
                  />
                </div>
              </div>
            </div>
          );
        } else if (service.category === "business") {
          return (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Business Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    placeholder="Enter business name"
                    value={formData.businessName || ""}
                    onChange={(e) => handleInputChange("businessName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="businessType">Business Type *</Label>
                  <Select onValueChange={(value) => handleInputChange("businessType", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select business type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="proprietorship">Proprietorship</SelectItem>
                      <SelectItem value="partnership">Partnership</SelectItem>
                      <SelectItem value="private-limited">Private Limited</SelectItem>
                      <SelectItem value="public-limited">Public Limited</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="gstNumber">GST Number</Label>
                  <Input
                    id="gstNumber"
                    placeholder="Enter GST number (if applicable)"
                    value={formData.gstNumber || ""}
                    onChange={(e) => handleInputChange("gstNumber", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="panNumber">PAN Number *</Label>
                  <Input
                    id="panNumber"
                    placeholder="Enter PAN number"
                    value={formData.panNumber || ""}
                    onChange={(e) => handleInputChange("panNumber", e.target.value)}
                  />
                </div>
              </div>
            </div>
          );
        } else {
          return (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Additional Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="purpose">Purpose of Application *</Label>
                  <Textarea
                    id="purpose"
                    placeholder="Describe the purpose of your application"
                    value={formData.purpose || ""}
                    onChange={(e) => handleInputChange("purpose", e.target.value)}
                  />
                </div>
              </div>
            </div>
          );
        }

      case 3:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Document Upload</h3>
            <div className="space-y-4">
              {service.required_documents?.map((doc, index) => {
                const docType = doc.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
                const isUploaded = !!uploadedFiles[docType];
                const isUploading = uploadingFiles[docType];
                
                return (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <Label className="font-medium">{doc}</Label>
                      <Badge className="bg-blue-100 text-blue-800">Required</Badge>
                    </div>
                    
                    {/* Always include file input for both upload and edit flows */}
                    <input
                      ref={(el) => fileInputRefs.current[docType] = el}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect(docType, e)}
                      className="hidden"
                    />

                    {!isUploaded ? (
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Button 
                            className="bg-blue-600 hover:bg-blue-700"
                            size="sm"
                            onClick={() => fileInputRefs.current[docType]?.click()}
                            disabled={isUploading || !user}
                          >
                            {isUploading ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Uploading...
                              </>
                            ) : !user ? (
                              <>
                                <Lock className="h-4 w-4 mr-2" />
                                Login Required
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4 mr-2" />
                                Upload Document
                              </>
                            )}
                          </Button>
                          <span className="text-sm text-muted-foreground">PDF, JPG, PNG (Max 5MB)</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <File className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-medium text-green-800">
                            {uploadedFiles[docType]?.file?.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const url = uploadedFiles[docType]?.url || (uploadedFiles[docType]?.file ? URL.createObjectURL(uploadedFiles[docType]!.file) : undefined);
                              if (url) window.open(url, '_blank');
                            }}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => fileInputRefs.current[docType]?.click()}
                          >
                            Edit
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="flex items-start space-x-2">
                <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium text-sm text-blue-800">Secure Document Upload</p>
                  <p className="text-xs text-blue-600 mt-1">
                    All uploaded documents will be encrypted and stored securely on the blockchain
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Payment</h3>
            <div className="bg-muted/30 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">Service Fee:</span>
                <span className="text-lg font-bold text-primary">{service.fees}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2"><CreditCard className="h-4 w-4" /><span>Net Banking / Card</span></div>
                    <Button onClick={() => { setShowPaymentModal(true); }}>Pay with Net Banking/Card</Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2"><Shield className="h-4 w-4" /><span>UPI</span></div>
                    <Button onClick={() => { setShowPaymentModal(true); }}>Pay with UPI</Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Review & Submit</h3>
                <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                    <h4 className="font-medium mb-2">Application Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Service:</span>
                    <span className="font-medium">{service.title}</span>
                      </div>
                  <div className="flex justify-between">
                    <span>Department:</span>
                    <span className="font-medium">{service.department}</span>
                      </div>
                  <div className="flex justify-between">
                    <span>Processing Time:</span>
                    <span className="font-medium">{service.processing_time}</span>
                      </div>
                  <div className="flex justify-between">
                    <span>Fee:</span>
                    <span className="font-medium">{service.fees}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="terms" checked={termsAccepted} onCheckedChange={(v:any)=>setTermsAccepted(!!v)} />
                    <Label htmlFor="terms" className="text-sm">
                  I agree to the terms and conditions and confirm that all information provided is accurate
                    </Label>
                  </div>
                </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="mb-8">
            <Button variant="outline" onClick={() => navigate('/services')} className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Services
            </Button>
            
            <div className="flex items-center space-x-4 mb-6">
              <div className="p-3 rounded-lg bg-primary/10">
                <IconComponent className="h-8 w-8 text-primary" />
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold">{service.title}</h1>
                <p className="text-muted-foreground">{service.description}</p>
              </div>
              <div className="text-right">
                <div className="flex items-center space-x-2 mb-2">
                  <div className={`w-3 h-3 rounded-full ${user ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-sm font-medium">
                    {user ? 'Authenticated' : 'Not Authenticated'}
                  </span>
                </div>
                {user && (
                  <p className="text-xs text-gray-500">
                    Logged in as: {user.email}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            {!user && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <div>
                      <p className="text-sm font-medium text-red-800">
                        Authentication Required
                      </p>
                      <p className="text-xs text-red-600">
                        You must be logged in to submit an application.
                      </p>
                </div>
                </div>
                  <Button 
                    className="bg-red-600 hover:bg-red-700 text-white"
                    size="sm"
                    onClick={() => navigate('/login')}
                  >
                    Login Now
                  </Button>
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Step {currentStep} of {totalSteps}</span>
                  <span className="text-sm text-muted-foreground">{Math.round((currentStep / totalSteps) * 100)}% Complete</span>
                </div>
                <Progress value={(currentStep / totalSteps) * 100} className="h-2" />
              </div>

          {/* Steps Indicator */}
          <div className="mb-8">
            <div className="flex items-center space-x-2 overflow-x-auto pb-2">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                    index + 1 < currentStep 
                      ? 'bg-green-600 text-white' 
                      : index + 1 === currentStep 
                        ? 'bg-green-100 text-green-700 border-2 border-green-600' 
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {index + 1 < currentStep ? <CheckCircle2 className="h-4 w-4 text-white" /> : index + 1}
                    </div>
                  <span className={`text-sm font-medium ${
                    index + 1 === currentStep ? 'text-primary' : 'text-muted-foreground'
                  }`}>
                    {step}
                  </span>
                  {index < steps.length - 1 && (
                    <div className="w-8 h-px bg-muted" />
                  )}
                  </div>
                ))}
              </div>
          </div>

          {/* Form Content */}
          <Card>
            <CardContent className="p-6">
              {renderStepContent()}
            </CardContent>
          </Card>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <Button 
              variant="outline" 
              onClick={handlePrevious}
              disabled={currentStep === 1 || !user}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            
            <div className="flex space-x-2">
            {currentStep < totalSteps ? (
                <Button 
                  className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
                  onClick={handleNext}
                  disabled={!user || !isStepValid(currentStep)}
                >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button 
                  className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 px-8 py-3 text-lg"
                onClick={handleSubmit}
                  disabled={isSubmitting || !user || !termsAccepted}
              >
                {isSubmitting ? "Submitting..." : "Submit Application"}
                <CheckCircle2 className="h-4 w-4 ml-2" />
              </Button>
            )}
            </div>
          </div>
        </div>
      </main>
      
      <Footer />

      {/* Success Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="sm:max-w-md animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center animate-pulse">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <DialogTitle className="text-center text-xl font-bold text-green-800">
              Application Submitted Successfully!
            </DialogTitle>
            <DialogDescription className="text-center text-gray-600">
              Your application has been received and is now under review.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Application Details */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3">Application Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Application ID:</span>
                  <span className="font-mono font-semibold text-blue-600">
                    {submittedApplicationId.substring(0, 8).toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Service:</span>
                  <span className="font-medium">{service?.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Department:</span>
                  <span className="font-medium">{service?.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                    Pending Review
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Submitted:</span>
                  <span className="font-medium">{new Date().toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-semibold text-blue-800 mb-2">What happens next?</h4>
              <ul className="space-y-1 text-sm text-blue-700">
                <li className="flex items-center">
                  <CheckCircle2 className="h-4 w-4 mr-2 text-blue-600" />
                  Your application will be reviewed by our officers
                </li>
                <li className="flex items-center">
                  <CheckCircle2 className="h-4 w-4 mr-2 text-blue-600" />
                  You'll receive updates via email and dashboard
                </li>
                <li className="flex items-center">
                  <CheckCircle2 className="h-4 w-4 mr-2 text-blue-600" />
                  Processing time: {service?.processing_time}
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button 
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                onClick={handleSuccessModalClose}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                View Dashboard
              </Button>
              <Button 
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white"
                onClick={handleSuccessModalClose}
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mock Payment Completed Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-md animate-in fade-in-0 zoom-in-95 duration-300">
          <DialogHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center animate-pulse">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <DialogTitle className="text-center text-xl font-bold text-green-800">
              Payment Completed
            </DialogTitle>
            <DialogDescription className="text-center text-gray-600">
              Your payment was successful. You can proceed to review and submit your application.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center pt-2">
            <Button onClick={() => { setShowPaymentModal(false); setPaymentCompleted(true); setCurrentStep(currentStep + 1); }} className="bg-green-600 hover:bg-green-700 text-white">
              Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApplicationForm;