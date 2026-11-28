import { Workspace } from "@/components/workspace";
export default async function App({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  return <Workspace path={(await params).path || []} />;
}
