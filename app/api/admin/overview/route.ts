import { NextResponse } from "next/server";
import {
  allowedCollectionsFor,
  allowedSubmissionTypesFor,
  canManageRolesPerm,
  canManageUsersPerm,
  canViewAudit,
  canViewMedia,
  canViewTrash,
  requireAdmin,
} from "@/lib/cms/auth";
import { getOverviewCounts, listSubmissions } from "@/lib/cms/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const perms = auth.user.permissions;
  const allowedCollections = allowedCollectionsFor(perms);
  const allowedSubmissionTypes = allowedSubmissionTypesFor(perms);
  const counts = getOverviewCounts({
    allowedCollections,
    allowedSubmissionTypes,
    canViewMedia: canViewMedia(perms),
    canViewTrash: canViewTrash(perms),
    canViewAudit: canViewAudit(perms),
    canManageUsers: canManageUsersPerm(perms),
    canManageRoles: canManageRolesPerm(perms),
  });
  const recentSubmissions =
    allowedSubmissionTypes.length > 0
      ? listSubmissions({ allowedTypes: allowedSubmissionTypes, limit: 8 })
      : [];
  return NextResponse.json({ ...counts, recentSubmissions });
}
