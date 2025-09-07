import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search, 
  Filter, 
  Building2, 
  Car, 
  UtensilsCrossed, 
  Home, 
  FileText, 
  Shield,
  Clock,
  Star,
  ArrowRight,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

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
  created_at: string;
}

const Services = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      console.log('Fetching services from Supabase...');
      
      // Simple query - get all services without any filters
      const { data, error } = await supabase
        .from('services')
        .select('*');

      console.log('Supabase response:', { data, error });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Services data:', data);
      console.log('Number of services found:', data?.length || 0);

      setServices(data || []);
      
      // Extract unique categories
      const uniqueCategories = [...new Set(data?.map(service => service.category) || [])] as string[];
      console.log('Unique categories:', uniqueCategories);
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error fetching services:', error);
      toast({
        title: "Error",
        description: `Failed to load services: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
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
      case 'security':
        return Shield;
      default:
        return FileText;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category.toLowerCase()) {
      case 'business':
        return 'Business Licenses';
      case 'vehicle':
        return 'Vehicle Registration';
      case 'food':
        return 'Food & Safety';
      case 'property':
        return 'Property & Construction';
      case 'legal':
        return 'Legal Documents';
      case 'security':
        return 'Security Clearances';
      default:
        return category;
    }
  };

  const filteredServices = services.filter(service => {
    const matchesSearch = service.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         service.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || service.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryOptions = [
    { value: "all", label: "All Categories" },
    ...categories.map(category => ({
      value: category,
      label: getCategoryLabel(category)
    }))
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-8 pb-20">
          <div className="container mx-auto px-4">
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading services...</p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">Government Services</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Browse and apply for all government licenses, permits, and certificates online
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col md:flex-row gap-4 mb-8 max-w-4xl mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full md:w-[200px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map(category => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={fetchServices} variant="outline">
              Test Connection
            </Button>
          </div>

          {/* Services Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service, index) => {
              const IconComponent = getCategoryIcon(service.category);
              return (
                <Card 
                  key={service.id}
                  className="group hover:shadow-elevated transition-all duration-300 animate-fade-in"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 rounded-lg bg-primary/10">
                        <IconComponent className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center space-x-1">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs">4.8</span>
                        </div>
                      </div>
                    </div>
                    <CardTitle className="text-lg group-hover:text-primary transition-colors">
                      {service.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {service.description}
                    </p>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center text-muted-foreground">
                          <Clock className="h-3 w-3 mr-1" />
                          {service.processing_time}
                        </div>
                        <div className="font-medium text-primary">
                          {service.fees}
                        </div>
                      </div>
                      
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Required Documents:</p>
                        <div className="flex flex-wrap gap-1">
                          {service.required_documents?.slice(0, 2).map((doc, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {doc}
                            </Badge>
                          ))}
                          {service.required_documents && service.required_documents.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{service.required_documents.length - 2} more
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <Button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" asChild>
                        <Link to={`/apply/${service.id}`}>
                          Apply Now
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredServices.length === 0 && (
            <div className="text-center py-12">
              <p className="text-lg text-muted-foreground">No services found matching your criteria</p>
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Services;