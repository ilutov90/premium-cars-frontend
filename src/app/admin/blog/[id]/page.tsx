"use client";

import { useParams } from "next/navigation";
import { BlogEditor } from "@/components/admin/blog-editor";

export default function BlogPostPage() {
  const id = Number(useParams<{ id: string }>().id);
  return <BlogEditor key={id} postId={id} />;
}
