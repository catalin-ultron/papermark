import { NextApiRequest, NextApiResponse } from "next";

import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getServerSession } from "next-auth/next";

import { errorhandler } from "@/lib/errorHandler";
import prisma from "@/lib/prisma";
import { CustomUser } from "@/lib/types";

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method === "POST") {
    // POST /api/teams/:teamId/documents/:id/archive
    const session = await getServerSession(req, res, authOptions);
    if (!session) {
      return res.status(401).end("Unauthorized");
    }

    const { teamId, id } = req.query as { teamId: string; id: string };
    const userId = (session.user as CustomUser).id;

    const { archived } = req.body as {
      archived: boolean;
    };

    if (typeof archived !== "boolean") {
      return res.status(400).json({ error: "Archived flag is required" });
    }

    try {
      // Check team access
      const teamAccess = await prisma.userTeam.findUnique({
        where: {
          userId_teamId: {
            userId,
            teamId,
          },
        },
      });

      if (!teamAccess) {
        return res.status(401).end("Unauthorized");
      }

      // Update the document
      const result = await prisma.document.updateMany({
        where: {
          id,
          teamId,
        },
        data: {
          archived,
        },
      });

      if (result.count === 0) {
        return res.status(404).json({ error: "Document not found" });
      }

      return res.status(200).json({
        message: `Document ${archived ? "archived" : "unarchived"} successfully`,
      });
    } catch (error) {
      errorhandler(error, res);
    }
  } else {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
