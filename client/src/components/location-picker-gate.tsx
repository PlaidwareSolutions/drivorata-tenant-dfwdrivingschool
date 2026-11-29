import { MapPin } from "lucide-react";
import type { Location } from "@shared/schema";

export function LocationPickerGate({
  locations,
  onSelect,
}: {
  locations: Location[];
  onSelect: (id: number) => void;
}) {
  return (
    <div className="max-w-2xl mx-auto py-12 px-4" data-testid="location-gate">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-4">
          <MapPin className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-2">
          Where will you be taking classes?
        </h2>
        <p className="text-muted-foreground">
          Package pricing varies by location. Select your location to see accurate pricing.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {locations.map((loc) => (
          <button
            key={loc.id}
            onClick={() => onSelect(loc.id)}
            className="group flex items-start gap-4 p-5 rounded-xl border-2 border-border bg-card hover:border-primary hover:bg-primary/5 transition-all text-left"
            data-testid={`location-gate-btn-${loc.id}`}
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                {loc.name}
              </p>
              {(loc.city || loc.state) && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {[loc.city, loc.state].filter(Boolean).join(", ")}
                </p>
              )}
              {loc.address && (
                <p className="text-xs text-muted-foreground mt-0.5">{loc.address}</p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
