import { DigitalTwinPanel } from "@/components/panels/DigitalTwinPanel";
import { GoalSimulatorPanel } from "@/components/panels/GoalSimulatorPanel";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
        <header className="mb-6 space-y-2">
          <p className="text-xs font-semibold tracking-wide text-zinc-500">
            AssetOS • Lifecycle Engine
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Translate financial decisions into life consequences.
          </h1>
          <p className="max-w-2xl text-sm text-zinc-600">
            Simulate your financial future from now until retirement and beyond.
            Goals are funded via savings (x) + loans (y) + assets (z).
            The engine checks if your retirement remains safe after each decision.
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
