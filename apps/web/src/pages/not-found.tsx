import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="font-display text-6xl font-semibold tracking-tight text-primary">404</p>
      <div>
        <p className="text-lg font-semibold">This page is out of orbit</p>
        <p className="text-[13px] text-muted-foreground">The page you were looking for does not exist or moved.</p>
      </div>
      <Button asChild variant="outline">
        <Link to="/">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
      </Button>
    </div>
  );
}
