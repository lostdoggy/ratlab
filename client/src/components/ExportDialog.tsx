import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Mail, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SessionData } from "@shared/schema";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionData: SessionData | null;
}

export function ExportDialog({ open, onOpenChange, sessionData }: ExportDialogProps) {
  const [professorEmail, setProfessorEmail] = useState("");
  const [studentName, setStudentName] = useState("");
  const [courseName, setCourseName] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleExportCSV = async () => {
    if (!sessionData || !sessionData.id) return;

    try {
      setIsSubmitting(true);
      const response = await apiRequest("POST", "/api/export", {
        sessionId: sessionData.id,
        format: "csv"
      });

      // Get text content from response
      const csvText = await response.text();
      
      // Create download
      const blob = new Blob([csvText], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `experiment-${sessionData.id}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Your experiment data has been downloaded as CSV."
      });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not export data. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!sessionData || !sessionData.id) return;

    try {
      setIsSubmitting(true);
      const response = await apiRequest("POST", "/api/export", {
        sessionId: sessionData.id,
        format: "pdf"
      });

      // Get binary content from response
      const pdfBlob = await response.blob();
      
      // Create download
      const url = window.URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `experiment-report-${sessionData.id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Your experiment report has been downloaded as PDF."
      });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not export PDF. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async () => {
    if (!sessionData || !sessionData.id || !professorEmail || !studentName) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await apiRequest("POST", "/api/submit-email", {
        sessionId: sessionData.id,
        professorEmail,
        studentName,
        courseName,
        notes
      });
      
      const result = await response.json();

      toast({
        title: "Submitted Successfully",
        description: result.message || `Results sent to ${professorEmail}`
      });
      onOpenChange(false);
      setProfessorEmail("");
      setStudentName("");
      setCourseName("");
      setNotes("");
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Could not send email. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Export & Submit Results</DialogTitle>
          <DialogDescription>
            Download your experiment data or submit it directly to your professor
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="download" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="download" data-testid="tab-download">
              <Download className="w-4 h-4 mr-2" />
              Download
            </TabsTrigger>
            <TabsTrigger value="email" data-testid="tab-email">
              <Mail className="w-4 h-4 mr-2" />
              Email
            </TabsTrigger>
          </TabsList>

          <TabsContent value="download" className="space-y-4">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Export your experiment data in your preferred format
              </p>
              <div className="grid gap-2">
                <Button
                  onClick={handleExportCSV}
                  variant="outline"
                  className="justify-start gap-2"
                  disabled={isSubmitting}
                  data-testid="button-export-csv"
                >
                  <FileText className="w-4 h-4" />
                  Export as CSV (Data)
                </Button>
                <Button
                  onClick={handleExportPDF}
                  variant="outline"
                  className="justify-start gap-2"
                  disabled={isSubmitting}
                  data-testid="button-export-pdf"
                >
                  <FileText className="w-4 h-4" />
                  Export as PDF Report
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="email" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student-name">Your Name *</Label>
                <Input
                  id="student-name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="John Doe"
                  data-testid="input-student-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="professor-email">Professor's Email *</Label>
                <Input
                  id="professor-email"
                  type="email"
                  value={professorEmail}
                  onChange={(e) => setProfessorEmail(e.target.value)}
                  placeholder="professor@university.edu"
                  data-testid="input-professor-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="course-name">Course Name</Label>
                <Input
                  id="course-name"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="PSY 101"
                  data-testid="input-course-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional comments or observations..."
                  rows={3}
                  data-testid="textarea-notes"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                onClick={handleEmailSubmit}
                disabled={isSubmitting || !professorEmail || !studentName}
                className="gap-2"
                data-testid="button-submit-email"
              >
                <Mail className="w-4 h-4" />
                {isSubmitting ? "Sending..." : "Send to Professor"}
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
