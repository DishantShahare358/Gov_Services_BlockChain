import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { FileText, CheckCircle2, AlertTriangle, Upload, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface ApplicationDetail {
  id: string;
  user_id: string;
  license_type: string;
  status: string;
  submission_date: string;
  application_data: any;
  user?: { email: string };
}

const STAGES = [
  'waiting',
  'information_check',
  'document_verification',
  'payment_check',
  'document_generation'
] as const;
type Stage = typeof STAGES[number];

const OfficerApplicationDetails = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isOfficer } = useAuth();

  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [stage, setStage] = useState<Stage>('waiting');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isOfficer) { navigate('/login'); return; }
    load();
  }, [user, isOfficer]);

  const load = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('applications')
        .select('*, user:user_id(email)')
        .eq('id', applicationId)
        .single();
      if (error) throw error;
      setApp(data as any);

      const { data: prog } = await supabase
        .from('application_progress')
        .select('stage')
        .eq('application_id', applicationId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (prog?.stage) setStage(prog.stage as Stage);
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to load application', variant: 'destructive' });
      navigate('/officer-dashboard');
    } finally { setLoading(false); }
  };

  const saveStage = async (newStage: Stage) => {
    try {
      setStage(newStage);
      await supabase.from('application_progress').insert({ application_id: applicationId, stage: newStage });
      toast({ title: 'Updated', description: 'Progress updated' });
    } catch {
      toast({ title: 'Error', description: 'Failed to update progress', variant: 'destructive' });
    }
  };

  const updateStatus = async (newStatus: 'approved' | 'rejected' | 'waiting') => {
    try {
      await supabase.from('applications').update({ status: newStatus }).eq('id', applicationId);
      toast({ title: 'Updated', description: `Status set to ${newStatus}` });
      load();
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-8 pb-20"><div className="container mx-auto px-4">Loading...</div></main>
        <Footer />
      </div>
    );
  }

  if (!app) return null;

  const progressIndex = STAGES.indexOf(stage);
  const progressValue = ((progressIndex + 1) / STAGES.length) * 100;

  return (
    <div className="min-h-screen bg-background">
      <Header isAuthenticated={true} userRole={'officer'} />
      <main className="pt-8 pb-20">
        <div className="container mx-auto px-4 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Application Details</h1>
            <Badge>{app.status === 'pending' ? 'waiting' : app.status}</Badge>
          </div>

          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-medium">Progress</div>
                <div className="text-sm text-muted-foreground">{Math.round(progressValue)}%</div>
              </div>
              <Progress value={progressValue} />
              <div className="flex flex-wrap gap-2">
                {STAGES.map((s) => (
                  <Button key={s} size="sm" variant={s === stage ? 'default' : 'outline'} onClick={() => saveStage(s)}>
                    {s.replace(/_/g, ' ')}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><FileText className="h-4 w-4 mr-2" />Applicant & Application</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div><span className="font-medium">Applicant Email:</span> {app.user?.email}</div>
              <div><span className="font-medium">Service:</span> {app.license_type}</div>
              <div><span className="font-medium">Submitted:</span> {new Date(app.submission_date).toLocaleString()}</div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button className="bg-green-600 hover:bg-green-700" onClick={() => updateStatus('approved')}>
              <CheckCircle2 className="h-4 w-4 mr-2" /> Approve
            </Button>
            <Button variant="destructive" onClick={() => updateStatus('rejected')}>
              <AlertTriangle className="h-4 w-4 mr-2" /> Reject
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OfficerApplicationDetails;


