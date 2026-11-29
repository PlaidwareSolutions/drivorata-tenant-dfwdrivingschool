import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[500px] flex items-center justify-center px-4" data-testid="page-not-found">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-foreground mb-2">Page Not Found</h2>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist. Let's get you back on the road.
        </p>
        <Link href="/">
          <Button data-testid="button-go-home">
            <Home className="mr-2 h-4 w-4" /> Return Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
