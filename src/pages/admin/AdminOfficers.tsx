import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Mail } from "lucide-react";

type Role = 'citizen' | 'officer' | 'admin';

interface AppUser { id: string; email: string; name: string; role: Role; }
interface Registration { id: string; full_name: string; email: string; department: string; government_id: string; id_card_url: string | null; status: string; created_at: string; }

const AdminOfficers = () => {
  const { user, isAdmin, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [search, setSearch] = useState("");
  const [registrations, setRegistrations] = useState<Registration[]>([]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    if (!isAdmin) { navigate('/dashboard'); return; }
    loadUsers();
    loadRegistrations();
  }, [user, isAdmin, authLoading, navigate]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('users').select('id,email,name,role').order('created_at', { ascending: false });
      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load users', variant: 'destructive' });
    } finally { setLoading(false); }
  };

  const updateRole = async (id: string, newRole: Role) => {
    try {
      const { error } = await supabase.from('users').update({ role: newRole }).eq('id', id);
      if (error) throw error;
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: newRole } : u));
      toast({ title: 'Updated', description: `Role set to ${newRole}` });
    } catch {
      toast({ title: 'Error', description: 'Failed to update role', variant: 'destructive' });
    }
  };

  const approveRegistration = async (registrationId: string) => {
    try {
      const { error } = await supabase.functions.invoke('approve-officer', { body: { registrationId } });
      if (error) throw error;
      setRegistrations(prev => prev.map(r => r.id === registrationId ? { ...r, status: 'approved' } : r));
      toast({ title: 'Approved', description: 'Officer approved and email sent.' });
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to approve', variant: 'destructive' });
    }
  };

  const rejectRegistration = async (registrationId: string) => {
    try {
      const { error } = await supabase.from('officer_registrations').update({ status: 'rejected', approved_by: user?.id }).eq('id', registrationId);
      if (error) throw error;
      setRegistrations(prev => prev.map(r => r.id === registrationId ? { ...r, status: 'rejected' } : r));
      toast({ title: 'Rejected', description: 'Registration rejected and email queued.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to reject', variant: 'destructive' });
    }
  };

  const loadRegistrations = async () => {
    const { data, error } = await supabase.from('officer_registrations').select('id, full_name, email, department, government_id, id_card_url, status, created_at').order('created_at', { ascending: false });
    if (!error) setRegistrations((data as any) || []);
  };

  const filtered = users.filter(u => u.email.toLowerCase().includes(search.toLowerCase()) || u.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-background">
      <Header isAuthenticated={!!user} userRole={role as any} />
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold">User & Role Management</h1>
            <div className="w-64"><Input placeholder="Search users..." value={search} onChange={e=>setSearch(e.target.value)} /></div>
          </div>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Pending Officer Registrations</CardTitle>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">No registrations found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4">Name</th>
                        <th className="text-left py-3 px-4">Email</th>
                        <th className="text-left py-3 px-4">Department</th>
                        <th className="text-left py-3 px-4">Gov ID</th>
                        <th className="text-left py-3 px-4">ID Card</th>
                        <th className="text-left py-3 px-4">Status</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrations.map(r => (
                        <tr key={r.id} className="border-b">
                          <td className="py-3 px-4">{r.full_name}</td>
                          <td className="py-3 px-4">{r.email}</td>
                          <td className="py-3 px-4">{r.department}</td>
                          <td className="py-3 px-4">{r.government_id}</td>
                          <td className="py-3 px-4">{r.id_card_url ? <a className="text-blue-600" href={r.id_card_url} target="_blank">View</a> : 'N/A'}</td>
                          <td className="py-3 px-4">{r.status}</td>
                          <td className="py-3 px-4 space-x-2">
                            <Button size="sm" onClick={() => approveRegistration(r.id)} disabled={r.status !== 'pending'}>Approve</Button>
                            <Button size="sm" variant="destructive" onClick={() => rejectRegistration(r.id)} disabled={r.status !== 'pending'}>Reject</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Users</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="py-12 text-center">Loading users...</div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">No users found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4">Email</th>
                        <th className="text-left py-3 px-4">Name</th>
                        <th className="text-left py-3 px-4">Role</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(u => (
                        <tr key={u.id} className="border-b">
                          <td className="py-3 px-4">{u.email}</td>
                          <td className="py-3 px-4">{u.name}</td>
                          <td className="py-3 px-4">
                            <Badge variant={u.role === 'admin' ? 'secondary' : u.role === 'officer' ? 'default' : 'outline'}>{u.role}</Badge>
                          </td>
                          <td className="py-3 px-4 space-x-2">
                            <Button size="sm" variant="outline" onClick={() => updateRole(u.id, 'citizen')}>Citizen</Button>
                            <Button size="sm" onClick={() => updateRole(u.id, 'officer')}>Officer</Button>
                            <Button size="sm" className="bg-red-600 hover:bg-red-700" onClick={() => updateRole(u.id, 'admin')}>Admin</Button>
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

export default AdminOfficers;


