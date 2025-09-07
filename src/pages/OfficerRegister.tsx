import { useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { User, Mail, Phone, Shield, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate } from "react-router-dom";

const OfficerRegister = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    department: "",
    government_id: "",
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
        const { error: uploadError } = await supabase.storage.from('officer-ids').upload(path, file, { upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('officer-ids').getPublicUrl(path);
        idCardUrl = data.publicUrl;
      }

      const { error } = await supabase.from('officer_registrations').insert({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        department: form.department,
        government_id: form.government_id,
        notes: form.notes,
        id_card_url: idCardUrl,
        status: 'pending'
      });
      if (error) throw error;
      toast({ title: 'Submitted', description: 'Registration sent for approval. You will receive an email upon approval.' });
      navigate('/login');
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to submit registration', variant: 'destructive' });
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold">Officer Registration</h1>
            <p className="text-xl text-muted-foreground">Submit your details for verification by Super Admin</p>
          </div>

          <Card className="shadow-corporate">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Register Officer Account
              </CardTitle>
              <CardDescription>Provide accurate information and a valid government ID document</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="full_name" className="pl-10" value={form.full_name} onChange={e=>setForm({ ...form, full_name: e.target.value })} required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Official Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="email" type="email" className="pl-10" value={form.email} onChange={e=>setForm({ ...form, email: e.target.value })} required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="phone" className="pl-10" value={form.phone} onChange={e=>setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" value={form.department} onChange={e=>setForm({ ...form, department: e.target.value })} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="govid">Government ID</Label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="govid" className="pl-10" value={form.government_id} onChange={e=>setForm({ ...form, government_id: e.target.value })} required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="idcard">Upload Government ID Card (image/PDF)</Label>
                  <Input id="idcard" type="file" accept="image/*,application/pdf" onChange={e=>setFile(e.target.files?.[0] || null)} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input id="notes" value={form.notes} onChange={e=>setForm({ ...form, notes: e.target.value })} />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Registration'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">Already requested registration?</p>
                <Button variant="outline" className="w-full" asChild>
                  <Link to="/login">Go to Officers Login</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OfficerRegister;


