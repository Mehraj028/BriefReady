import { useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { Footer } from "./components/Footer";
import { Navbar } from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { AnalysisResultsPage } from "./pages/AnalysisResultsPage";
import { ClientQuestionsPage } from "./pages/ClientQuestionsPage";
import { CreateBriefPage } from "./pages/CreateBriefPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FinalBriefPage } from "./pages/FinalBriefPage";
import { HelpAboutPage } from "./pages/HelpAboutPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { MyProjectsPage } from "./pages/MyProjectsPage";
import { NewAnalysisPage } from "./pages/NewAnalysisPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { SavedBriefsPage } from "./pages/SavedBriefsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SignupPage } from "./pages/SignupPage";
import type { BriefAnalysisResponse, EditableBrief } from "./types/brief";

function toEditableBrief(analysis: BriefAnalysisResponse): EditableBrief {
  return {
    projectTitle: analysis.projectTitle,
    overview: analysis.overview,
    targetAudience: analysis.briefSections.targetAudience || "To be confirmed",
    confirmedObjectives: analysis.briefSections.confirmedObjectives.map(
      (item) => item.text
    ),
    confirmedDeliverables: analysis.deliverables,
    confirmedFeatures: analysis.briefSections.confirmedFeatures.map(
      (item) => item.text
    ),
    technicalRequirements:
      analysis.briefSections.technicalRequirements?.map((i) => i.text) ?? [],
    designRequirements:
      analysis.briefSections.designRequirements?.map((i) => i.text) ?? [],
    constraints: analysis.briefSections.constraints.map((item) => item.text),
    timeline: analysis.briefSections.timeline?.text ?? "",
    responsibilities: analysis.briefSections.responsibilities.map(
      (item) => item.text
    ),
    explicitExclusions:
      analysis.confirmedExclusions?.map((e) => e.item) ?? [],
    unresolvedDecisions: analysis.unresolvedDecisions,
    definitionOfDone:
      analysis.briefSections.definitionOfDone || "To be confirmed",
  };
}

function PublicShell({
  hasAnalysis,
  children,
}: {
  hasAnalysis: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar hasAnalysis={hasAnalysis} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function ProtectedShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

export function App() {
  const [requestText, setRequestText] = useState("");
  const [analysis, setAnalysis] = useState<BriefAnalysisResponse | null>(null);
  const [editableBrief, setEditableBrief] = useState<EditableBrief | null>(
    null
  );

  const handleAnalysisComplete = (
    submittedText: string,
    result: BriefAnalysisResponse
  ) => {
    setRequestText(submittedText);
    setAnalysis(result);
    setEditableBrief(toEditableBrief(result));
  };

  const handleStartNew = () => {
    setRequestText("");
    setAnalysis(null);
    setEditableBrief(null);
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Landing & Quick MVP Flow */}
          <Route
            path="/"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <HomePage />
              </PublicShell>
            }
          />
          <Route
            path="/login"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <LoginPage />
              </PublicShell>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <SignupPage />
              </PublicShell>
            }
          />
          <Route
            path="/create"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <CreateBriefPage
                  requestText={requestText}
                  onRequestTextChange={setRequestText}
                  onAnalysisComplete={handleAnalysisComplete}
                />
              </PublicShell>
            }
          />
          <Route
            path="/analysis"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <AnalysisResultsPage
                  analysis={analysis}
                  originalRequest={requestText}
                />
              </PublicShell>
            }
          />
          <Route
            path="/questions"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <ClientQuestionsPage analysis={analysis} />
              </PublicShell>
            }
          />
          <Route
            path="/brief"
            element={
              <PublicShell hasAnalysis={analysis !== null}>
                <FinalBriefPage
                  brief={editableBrief}
                  onUpdateBrief={setEditableBrief}
                  onStartNew={handleStartNew}
                />
              </PublicShell>
            }
          />

          {/* Protected Workspace Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedShell>
                <DashboardPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/new-analysis"
            element={
              <ProtectedShell>
                <NewAnalysisPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedShell>
                <MyProjectsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <ProtectedShell>
                <ProjectDetailPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/saved-briefs"
            element={
              <ProtectedShell>
                <SavedBriefsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedShell>
                <ProfilePage />
              </ProtectedShell>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedShell>
                <SettingsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/help"
            element={
              <ProtectedShell>
                <HelpAboutPage />
              </ProtectedShell>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
