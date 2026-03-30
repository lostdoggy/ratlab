import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { sessionDataSchema, exportRequestSchema, emailSubmissionSchema } from "@shared/schema";
import { z } from "zod";
import PDFDocument from "pdfkit";

export async function registerRoutes(app: Express): Promise<Server> {
  // Save session
  app.post("/api/sessions", async (req, res) => {
    try {
      const sessionData = sessionDataSchema.parse(req.body);
      const savedSession = await storage.saveSession(sessionData);
      res.json(savedSession);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid session data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to save session" });
      }
    }
  });

  // Get session
  app.get("/api/sessions/:id", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.id);
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to retrieve session" });
    }
  });

  // Get all sessions
  app.get("/api/sessions", async (req, res) => {
    try {
      const sessions = await storage.getAllSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ error: "Failed to retrieve sessions" });
    }
  });

  // Export session data
  app.post("/api/export", async (req, res) => {
    try {
      const { sessionId, format } = exportRequestSchema.parse(req.body);
      const session = await storage.getSession(sessionId);
      
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }

      if (format === "csv") {
        // Generate CSV
        const headers = ["Timestamp", "Event Type", "Value"];
        const rows = session.events.map(event => [
          event.timestamp.toString(),
          event.type,
          event.value !== undefined ? JSON.stringify(event.value) : ""
        ]);

        const csv = [
          headers.join(","),
          ...rows.map(row => row.join(","))
        ].join("\n");

        // Add statistics section
        const statsSection = [
          "",
          "Session Statistics",
          `Total Responses,${session.statistics.totalResponses}`,
          `Reinforcements,${session.statistics.reinforcements}`,
          `Response Rate,${session.statistics.responseRate}`,
          `Correct Responses,${session.statistics.correctResponses || "N/A"}`,
          `Incorrect Responses,${session.statistics.incorrectResponses || "N/A"}`
        ].join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename=experiment-${sessionId}.csv`);
        res.send(csv + "\n" + statsSection);
      } else if (format === "pdf") {
        // Generate PDF using PDFKit
        const doc = new PDFDocument({ margin: 50 });
        const chunks: Buffer[] = [];
        
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          res.setHeader("Content-Type", "application/pdf");
          res.setHeader("Content-Disposition", `attachment; filename=experiment-${sessionId}.pdf`);
          res.send(pdfBuffer);
        });

        // Title
        doc.fontSize(20).text("Virtual Rat Lab - Experiment Report", { align: 'center' });
        doc.moveDown();
        doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
        doc.moveDown(2);

        // Experiment Info
        doc.fontSize(14).text("Experiment Information", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Name: ${session.config.name}`);
        doc.text(`Type: ${session.config.type}`);
        doc.text(`Session ID: ${session.id}`);
        doc.text(`Start Time: ${new Date(session.startTime).toLocaleString()}`);
        doc.text(`End Time: ${session.endTime ? new Date(session.endTime).toLocaleString() : "In Progress"}`);
        doc.moveDown(1.5);

        // Statistics
        doc.fontSize(14).text("Statistics", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Total Responses: ${session.statistics.totalResponses}`);
        doc.text(`Reinforcements: ${session.statistics.reinforcements}`);
        doc.text(`Response Rate: ${session.statistics.responseRate.toFixed(2)} per minute`);
        if (session.statistics.correctResponses !== undefined) {
          doc.text(`Correct Responses: ${session.statistics.correctResponses}`);
        }
        if (session.statistics.incorrectResponses !== undefined) {
          doc.text(`Incorrect Responses: ${session.statistics.incorrectResponses}`);
        }
        doc.moveDown(1.5);

        // Experiment Parameters
        if (session.config.parameters && Object.keys(session.config.parameters).length > 0) {
          doc.fontSize(14).text("Experiment Parameters", { underline: true });
          doc.moveDown(0.5);
          doc.fontSize(10);
          Object.entries(session.config.parameters).forEach(([key, value]) => {
            doc.text(`${key}: ${JSON.stringify(value)}`);
          });
          doc.moveDown(1.5);
        }

        // Event Log
        doc.fontSize(14).text("Event Log", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(9);
        const eventsToShow = Math.min(100, session.events.length);
        session.events.slice(0, eventsToShow).forEach((event, index) => {
          const timestamp = (event.timestamp / 1000).toFixed(2);
          const valueStr = event.value ? ` (${JSON.stringify(event.value)})` : "";
          doc.text(`[${timestamp}s] ${event.type}${valueStr}`, { continued: false });
        });
        
        if (session.events.length > eventsToShow) {
          doc.moveDown(0.5);
          doc.text(`... and ${session.events.length - eventsToShow} more events`);
        }
        
        doc.moveDown(1);
        doc.fontSize(10);
        doc.text(`Total Events: ${session.events.length}`);

        doc.end();
      } else {
        res.status(400).json({ error: "Invalid format" });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid export request", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to export data" });
      }
    }
  });

  // Submit via email
  app.post("/api/submit-email", async (req, res) => {
    try {
      const submission = emailSubmissionSchema.parse(req.body);
      const session = await storage.getSession(submission.sessionId);
      
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }

      // In production, you would integrate with an email service here
      // For MVP, we'll simulate the email being sent
      console.log("Email submission:", {
        to: submission.professorEmail,
        from: submission.studentName,
        subject: `Lab Results - ${session.config.name}`,
        sessionData: {
          id: session.id,
          experiment: session.config.name,
          statistics: session.statistics
        }
      });

      // Simulate success
      res.json({
        success: true,
        message: `Results sent to ${submission.professorEmail}`,
        sessionId: session.id
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid submission data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to send email" });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
