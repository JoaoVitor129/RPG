import type { CSSProperties } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "../../components/ui/button";
import type { Campaign } from "../../domain/campaign";
import { changeMeter, meterStage, type Meter } from "../../domain/narrative";
import { useWorkspace } from "../../stores/workspace";
import { synchronizeMeter } from "../presentation/channel";

export function useMeterAdjustment(campaign?: Campaign) {
  const update = useWorkspace((state) => state.update);
  return async (id: string, delta: number) => {
    if (!campaign) return;
    let value: Meter | undefined;
    await update(campaign.id, (current) => ({
      meters: current.meters.map((item) => {
        if (item.id !== id) return item;
        value = changeMeter(item, delta);
        return value;
      }),
    }));
    if (value) synchronizeMeter(campaign.id, value);
  };
}
export function MeterDisplay({
  meter,
  adjust,
}: {
  meter: Meter;
  adjust: (delta: number) => void;
}) {
  const stage = meterStage(meter);
  const width = meter.max - meter.min;
  const progress = meter.value - meter.min;
  const segments = Math.min(width, 10);
  return (
    <div
      className="meter"
      style={{ "--stage-color": meter.color } as CSSProperties}
    >
      <div className="meter-title">
        <strong>{meter.name}</strong>
        <span>
          {meter.value} <small>/ {meter.max}</small>
        </span>
      </div>
      {segments > 0 && (
        <div className="meter-segments configured-meter" aria-hidden="true">
          {Array.from({ length: segments }, (_, index) => (
            <i
              key={index}
              className={
                (index + 1) * width <= progress * segments ? "filled" : ""
              }
            />
          ))}
        </div>
      )}
      <div className="meter-footer">
        <p title={stage?.consequence}>
          <span className="meter-dot" />
          {stage?.name ?? "Sem estágio neste valor"}
        </p>
        <div className="actions">
          <Button
            size="icon"
            aria-label={"Diminuir " + meter.name}
            disabled={meter.value <= meter.min}
            onClick={() => adjust(-1)}
          >
            <Minus size={14} />
          </Button>
          <Button
            size="icon"
            aria-label={"Aumentar " + meter.name}
            disabled={meter.value >= meter.max}
            onClick={() => adjust(1)}
          >
            <Plus size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
