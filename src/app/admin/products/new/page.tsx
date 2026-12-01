import ProductForm from "../ProductForm";

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div>
      <h1 className="mb-6 text-4xl">Add New Product</h1>
      <ProductForm notice={{ error: sp.error }} />
    </div>
  );
}
