import { notFound } from "next/navigation";
import companiesData from "@/data/companies.json";
import type { Company } from "@/types";
import { CompanyProfile } from "@/components/company-profile";

const companies: Company[] = companiesData as Company[];

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const company = companies.find((c) => c.id === id);
  if (!company) notFound();
  return <CompanyProfile company={company} />;
}
