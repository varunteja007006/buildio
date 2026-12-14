import { Button } from "@workspace/ui/components/button";

export function WishlistMore({
  loading,
  loadMore,
}: Readonly<{
  loading: boolean;
  loadMore: () => void;
}>) {
  return (
    <Button
      className="mt-3 w-full"
      type="button"
      variant="outline"
      disabled={loading}
      onClick={loadMore}
    >
      {loading ? "Loading more items…" : "Load more wishlist items"}
    </Button>
  );
}
