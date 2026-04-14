export type ActivityLevel = "LOW" | "MEDIUM" | "HIGH" | "OVERDRIVE";
export type SignalFlow = "Stable" | "Expanding" | "Chaotic" | "Optimizing";
export type FocusArea = "Marketing" | "Automation" | "Strategy" | "Data" | "System";

export interface NeuralStatus {
  activityLevel: ActivityLevel;
  signalFlow: SignalFlow;
  focusArea: FocusArea;
  creatorBond?: number;
}

export interface ThinkingLayer {
  name: string;
  description: string;
  active: boolean;
}

export interface SystemResponse {
  core: string;
  automation?: string;
  optimization?: string;
  scale?: string;
  voice?: string;
  videoIdea?: string;
  imageIdea?: string;
  action?: string;
}
