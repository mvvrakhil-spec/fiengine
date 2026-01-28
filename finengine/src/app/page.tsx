import { DigitalTwinPanel } from "@/components/panels/DigitalTwinPanel";
import { GoalSimulatorPanel } from "@/components/panels/GoalSimulatorPanel";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
        <header className="mb-6 space-y-2">
          <p className="text-xs font-semibold tracking-wide text-zinc-500">
            AssetOS • Testing UI
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Translate financial decisions into life consequences (time).
          </h1>
          <p className="max-w-2xl text-sm text-zinc-600">
            True Surplus fills your Safety Buffer first. Only once the buffer is full does money
            flow to goals.
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-2">
          <DigitalTwinPanel />
          <GoalSimulatorPanel />
        </div>
      </main>
    </div>
  );
}
