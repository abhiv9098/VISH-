import { redirect } from 'next/navigation';

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  if (params?.category) {
    redirect(`/?category=${encodeURIComponent(params.category)}`);
  }
  redirect('/');
}
