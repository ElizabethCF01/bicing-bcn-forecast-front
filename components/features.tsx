import { Card } from "@/components/ui/card";
import { Brain, Clock, MapPin, TrendingUp } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI Predictions",
    description:
      "Machine learning algorithms predict future bike availability at each station.",
  },
  {
    icon: Clock,
    title: "Real-Time",
    description:
      "Real-time data updates ensure you always know the current status of stations.",
  },
  {
    icon: MapPin,
    title: "All Stations",
    description:
      "Access information on over 500 Bicing stations throughout Barcelona.",
  },
  {
    icon: TrendingUp,
    title: "Trend Analysis",
    description:
      "Visualize usage patterns and find the best times to use Bicing.",
  },
];

export function Features() {
  return (
    <section className="py-24 px-4 bg-muted/30">
      <div className="container mx-auto">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold text-balance">
            Why use our platform?
          </h2>
          <p className="text-xl text-muted-foreground text-pretty max-w-2xl mx-auto">
            Advanced technology to make your Bicing experience more efficient.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="p-6 hover:shadow-lg transition-shadow bg-card border-border"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-card-foreground">
                {feature.title}
              </h3>
              <p className="text-muted-foreground text-pretty">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
