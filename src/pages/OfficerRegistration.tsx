import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { User, Mail, Phone, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const OfficerRegistration = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    department: "",
    government_id: "",
    phone: "",
    notes: "",
  });
  const [file, setFile] = useState<File | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let idCardUrl: string | undefined = undefined;
      if (file) {
        const path = `${Date.now()}-${file.name}`;
        const { error: uploadError } = await supabase.storage.from('officer-ids').upload(path, file, {
          upsert: false,
          cacheControl: '3600',
          contentType: file.type || 'application/octet-stream'
        });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('officer-ids').getPublicUrl(path);
        idCardUrl = data.publicUrl;
      }

      const { error } = await supabase.from('officer_registrations').insert({
        full_name: form.full_name,
        email: form.email,
        department: form.department,
        government_id: form.government_id,
        phone: form.phone,
        notes: form.notes,
        id_card_url: idCardUrl,
        status: 'pending'
      });
      if (error) throw error;
      toast({ title: 'Submitted', description: 'Your registration request has been submitted for approval.' });
      setForm({ full_name: "", email: "", department: "", government_id: "", phone: "", notes: "" });
      setFile(null);
    } catch (err: any) {
      console.error('Officer registration failed:', err);
      const message = err?.message || String(err) || 'Failed to submit registration';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally { setLoading(false); }
  };

  return (
    <Card className="shadow-corporate">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5 text-primary" />
          Officer Registration
        </CardTitle>
        <CardDescription>Submit your details for verification by Super Admin</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="officer-full-name">Full Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="officer-full-name" className="pl-10" value={form.full_name} onChange={e=>setForm({ ...form, full_name: e.target.value })} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="officer-email">Official Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="officer-email" type="email" className="pl-10" value={form.email} onChange={e=>setForm({ ...form, email: e.target.value })} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="officer-phone">Phone</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="officer-phone" className="pl-10" value={form.phone} onChange={e=>setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="officer-department">Department</Label>
            <Input id="officer-department" value={form.department} onChange={e=>setForm({ ...form, department: e.target.value })} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="officer-gov-id">Government ID</Label>
            <div className="relative">
              <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input id="officer-gov-id" className="pl-10" value={form.government_id} onChange={e=>setForm({ ...form, government_id: e.target.value })} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="officer-id-card">Upload Government ID Card (image/PDF)</Label>
            <Input id="officer-id-card" type="file" accept="image/*,application/pdf" onChange={e=>setFile(e.target.files?.[0] || null)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="officer-notes">Notes</Label>
            <Input id="officer-notes" value={form.notes} onChange={e=>setForm({ ...form, notes: e.target.value })} />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Submitting...' : 'Submit Registration'}</Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default OfficerRegistration;


