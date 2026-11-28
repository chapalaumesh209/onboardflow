import { notFound } from "next/navigation";
import { z } from "zod";
import { Portal } from "@/components/portal";

export default async function Page({
  params,
}: {
  params: Promise<{ entityType: string; entityId: string; slug: string }>;
}) {
  const { entityType, entityId } = await params;
  if (
    !["employees", "vendors"].includes(entityType) ||
    !z.uuid().safeParse(entityId).success
  )
    notFound();
  return (
    <Portal
      expectedEntityId={entityId}
      expectedEntityType={entityType === "employees" ? "employee" : "vendor"}
    />
  );
}
