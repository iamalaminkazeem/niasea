import ProductForm from "../ProductForm";

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <div>
      <h1 className="mb-6 text-4xl">Edit product</h1>
      <ProductForm id={id} notice={sp} />
    </div>
  );
}
