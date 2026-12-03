import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrainNote } from "@/components/brain/BrainNote";
import { loadBrainDetail } from "@/lib/brain-server";
import { withPageSocialMetadata } from "@/lib/page-social-metadata";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const node = (await loadBrainDetail(slug))?.node;
  if (!node) return { title: "기록을 찾을 수 없습니다", robots: { index: false, follow: false } };
  return withPageSocialMetadata({ title: `${node.title} · Second Brain`, description: node.summary, alternates: { canonical: `/brain/${node.id}` } }, `/brain/${node.id}`);
}

export default async function BrainDetailPage({ params }: Props) {
  const { slug } = await params;
  const detail = await loadBrainDetail(slug);
  if (!detail) notFound();
  const { node, related } = detail;
  return <div className="brain-detail-page"><Link className="brain-back-link" href={`/brain?note=${node.id}`}><ArrowLeft size={16} aria-hidden="true" />Second Brain에서 연결 보기</Link><BrainNote node={node} related={related} asPage /></div>;
}
