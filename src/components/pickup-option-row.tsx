import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PickupOptionRowProps {
  pickupHotel: string;
  pickupMeet: string;
  pickupMode: "hotel" | "meet";
  onPickupModeChange: (mode: "hotel" | "meet") => void;
  onPickupHotel: (value: string) => void;
  onPickupMeet: (value: string) => void;
}

export function PickupOptionRow({
  pickupHotel,
  pickupMeet,
  pickupMode,
  onPickupModeChange,
  onPickupHotel,
  onPickupMeet,
}: PickupOptionRowProps) {
  function onChange(mode: "hotel" | "meet", raw: string) {
    if (mode === "hotel") {
      onPickupModeChange("hotel");
      onPickupHotel(raw);
    } else {
      onPickupModeChange("meet");
      onPickupMeet(raw);
    }
  }

  return (
    <div className="space-y-1.5 sm:col-span-2">
      <Label htmlFor="pickup-mode">Pickup option</Label>
      <div className="rounded-xl border border-border/80 bg-slate-50 p-1.5">
        <div className="flex gap-1.5">
          <button
            type="button"
            data-active={pickupMode === "hotel"}
            onClick={() => onPickupModeChange("hotel")}
            className={
              "flex-1 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50\n              " +
              (pickupMode === "hotel"
                ? "bg-primary/5 text-foreground border border-primary/20 shadow-sm"
                : "bg-white border border-border/80 text-muted-foreground hover:bg-muted/60")
            }
          >
            Pickup from hotel / area
          </button>
          <button
            type="button"
            data-active={pickupMode === "meet"}
            onClick={() => onPickupModeChange("meet")}
            className={
              "flex-1 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50\n              " +
              (pickupMode === "meet"
                ? "bg-primary/5 text-foreground border border-primary/20 shadow-sm"
                : "bg-white border border-border/80 text-muted-foreground hover:bg-muted/60")
            }
          >
            Meet us at the station
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground text-center pt-1.5">
          Choose one, then fill in the details below.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={pickupMode === "hotel" ? "space-y-1.5" : "space-y-1.5 opacity-40 sm:pointer-events-none sm:select-none"}>
          <Label htmlFor="pickup-hotel">
            Hotel / area (pickup)
          </Label>
          <Input
            id="pickup-hotel"
            name="pickup-hotel"
            value={pickupHotel}
            onChange={(event) =>
              onChange("hotel", event.target.value)
            }
            placeholder="e.g. Quest Hotel, Cebu City"
            disabled={pickupMode !== "hotel"}
            aria-readonly={pickupMode !== "hotel"}
          />
        </div>
        <div className={pickupMode === "meet" ? "space-y-1.5" : "space-y-1.5 opacity-40 sm:pointer-events-none sm:select-none"}>
          <Label htmlFor="pickup-meet">Meet-up location</Label>
          <Input
            id="pickup-meet"
            name="pickup-meet"
            value={pickupMeet}
            onChange={(event) =>
              onChange("meet", event.target.value)
            }
            placeholder="e.g. Cebu Pier 1"
            disabled={pickupMode !== "meet"}
            aria-readonly={pickupMode !== "meet"}
          />
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground px-1">
        If your tour does not offer free pickup, pick “Meet us at the
        station” — we will confirm the spot with you by message.
      </p>
    </div>
  );
}
