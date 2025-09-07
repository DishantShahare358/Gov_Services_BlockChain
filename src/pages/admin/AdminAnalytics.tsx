import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SeriesPoint { label: string; value: number }

const AdminAnalytics = () => {
  const { user, isAdmin, role } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [byDepartment, setByDepartment] = useState<SeriesPoint[]>([]);
  const [byStatus, setByStatus] = useState<SeriesPoint[]>([]);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (!isAdmin) { navigate('/dashboard'); return; }
    load();
  }, [user, isAdmin, navigate]);

  const load = async () => {
    try {
      // Aggregate applications by status
      const statuses = ['pending','approved','rejected','processing'];
      const statusCounts: SeriesPoint[] = [];
      for (const st of statuses) {
        const { count } = await supabase.from('applications').select('*', { count: 'exact', head: true }).eq('status', st);
        statusCounts.push({ label: st, value: count || 0 });
      }
      setByStatus(statusCounts);

      // By department via services table (approx by active services)
      const { data } = await supabase.from('services').select('department');
      const map: Record<string, number> = {};
      (data || []).forEach((s: any) => { map[s.department] = (map[s.department] || 0) + 1; });
      setByDepartment(Object.entries(map).map(([k,v]) => ({ label: k, value: v })));
    } catch {
      toast({ title: 'Error', description: 'Failed to load analytics', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header isAuthenticated={!!user} userRole={role as any} />
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4 space-y-6">
          <h1 className="text-2xl font-bold">Analytics</h1>
          <Card>
            <CardHeader>
              <CardTitle>Applications by Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {byStatus.map(p => (
                  <div key={p.label} className="p-4 rounded border">
                    <div className="text-sm text-muted-foreground">{p.label}</div>
                    <div className="text-3xl font-bold">{p.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Active Services by Department</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {byDepartment.map(p => (
                  <div key={p.label} className="p-4 rounded border">
                    <div className="text-sm text-muted-foreground">{p.label}</div>
                    <div className="text-3xl font-bold">{p.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminAnalytics;


