import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Service { id: string; title: string; department: string; fees: string; category: string; is_active: boolean; }

const AdminDepartments = () => {
  const { user, isAdmin, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    if (!isAdmin) { navigate('/dashboard'); return; }
    loadServices();
  }, [user, isAdmin, authLoading, navigate]);

  const loadServices = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('services').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setServices((data as any) || []);
    } catch {
      toast({ title: 'Error', description: 'Failed to load services', variant: 'destructive' });
    } finally { setLoading(false); }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    try {
      const { error } = await supabase.from('services').update({ is_active: !isActive }).eq('id', id);
      if (error) throw error;
      setServices(prev => prev.map(s => s.id === id ? { ...s, is_active: !isActive } : s));
    } catch {
      toast({ title: 'Error', description: 'Failed to update service', variant: 'destructive' });
    }
  };

  const filtered = services.filter(s => s.title.toLowerCase().includes(search.toLowerCase()) || s.department.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-background">
      <Header isAuthenticated={!!user} userRole={role as any} />
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold">Departments & Services</h1>
            <div className="w-64"><Input placeholder="Search services..." value={search} onChange={e=>setSearch(e.target.value)} /></div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Services</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="py-12 text-center">Loading services...</div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">No services found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4">Title</th>
                        <th className="text-left py-3 px-4">Department</th>
                        <th className="text-left py-3 px-4">Category</th>
                        <th className="text-left py-3 px-4">Fees</th>
                        <th className="text-left py-3 px-4">Status</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(s => (
                        <tr key={s.id} className="border-b">
                          <td className="py-3 px-4">{s.title}</td>
                          <td className="py-3 px-4">{s.department}</td>
                          <td className="py-3 px-4">{s.category}</td>
                          <td className="py-3 px-4">{s.fees}</td>
                          <td className="py-3 px-4">{s.is_active ? 'Active' : 'Inactive'}</td>
                          <td className="py-3 px-4 space-x-2">
                            <Button size="sm" variant="outline" onClick={() => toggleActive(s.id, s.is_active)}>{s.is_active ? 'Deactivate' : 'Activate'}</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminDepartments;


