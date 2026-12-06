import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="space-y-2">
      <p>This page does not exist.</p>
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">Go to Overview</Link>
    </div>
  );
}
