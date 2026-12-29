"use client";

import { useParams } from "next/navigation";

import { ClaimCase } from "@/components/admin/ClaimCase";

export default function ClaimPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  return <ClaimCase id={id} />;
}
