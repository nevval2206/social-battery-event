export type TimeOfDay = "morning" | "afternoon" | "evening" | "night";
export type GroupSize = "solo" | "small" | "medium" | "large";
export type EnergyLevel = "low" | "medium" | "high";

export interface LatLon {
  lat: number;
  lon: number;
}

export interface EventRecord extends LatLon {
  id: string;
  name: string;
  cost: number;
  time: TimeOfDay | string;
  capacity: boolean;
  group: GroupSize | string;
  tags: string[];
  energy: EnergyLevel | string;
  source: string;
  duration?: number;
  social_intensity?: number;
  quietness?: number;
  energy_cost?: number;
  planning_type?: string;
  weather_dependency?: string;
  flexibility?: number;
}

export interface UserPreferences {
  battery: number;
  budget: number;
  radiusKm: number;
  searchQuery: string;
  time: string;
  mood: string;
  group: string;
  interests: Set<string>;
}

export interface ScoreComponents {
  interests: number;
  mood: number;
  energy: number;
  budget: number;
  distance: number;
  feedback: number;
  lowBatteryBonus: number;
}

export interface EventScore {
  total: number;
  rawTotal: number;
  matches: string[];
  components: ScoreComponents;
  distance: number;
}

export interface RankedEvent {
  event: EventRecord;
  scoring: EventScore;
}

export interface RejectedEvent {
  event: EventRecord;
  why: string[];
}

export interface EventIndexes {
  byId: Map<string, EventRecord>;
  byTime: Map<string, Set<string>>;
  byGroup: Map<string, Set<string>>;
  byTag: Map<string, Set<string>>;
}

export interface RecommendResult {
  ranked: RankedEvent[];
  rejected: RejectedEvent[];
  validCount: number;
  candidateCount: number;
  indexes: EventIndexes;
  events: EventRecord[];
  searchCount: number;
}

export interface NamedLocation extends LatLon {
  label: string;
}

export interface Landmark extends LatLon {
  name: string;
  short: string;
  note: string;
  icon: string;
}

export interface EchoFriendInput {
  name: string;
  location: string;
  social_battery: number;
  budget: number;
  interests: string;
  walking_tolerance: number;
}

export interface EchoFriend extends LatLon {
  name: string;
  location: string;
  social_battery: number;
  budget: number;
  interests: Set<string>;
  walking_tolerance: number;
}

export interface EchoEvent extends EventRecord {
  event_id: string;
  capacity_available: boolean;
  group_size: string;
  energy_level: string;
  planning_type: string;
  duration: number;
  social_intensity: number;
  quietness: number;
  energy_cost: number;
  weather_dependency: string;
  flexibility: number;
}

export interface TravelFairness {
  score: number;
  times: number[];
  average: number;
  min: number;
  max: number;
  gap: number;
}

export interface TimeComfort {
  score: number;
  totalMinutes: number;
  sharedTransition: number;
}

export interface EchoScore {
  interestHarmony: number;
  batteryFit: number;
  budgetFit: number;
  total: number;
}

export interface EchoPlan {
  meeting_point: EchoEvent;
  main_event: EchoEvent;
  sequence: EchoEvent[];
  friend_travel_times: Record<string, number>;
  average_travel_time: number;
  min_travel_time: number;
  max_travel_time: number;
  fairness_gap: number;
  total_cost: number;
  total_minutes: number;
  travel_fairness: TravelFairness;
  time_comfort: TimeComfort;
  meeting_point_bonus: number;
  penalties: Record<string, number>;
  score: EchoScore;
}

export interface EchoResult {
  best: EchoPlan | null;
  plans: EchoPlan[];
  group: EchoFriend[];
}

export interface RoutePoint extends LatLon {}

export interface GraphNode extends LatLon {
  id: string;
  kind?: string;
}

export interface RoadGraph {
  nodes: Record<string, GraphNode>;
  adjacency: Map<string, Array<{ id: string; weight: number }>>;
  startId?: string;
  targetId?: string;
}

export interface DijkstraReachableResult {
  reachable: GraphNode[];
  distances: Map<string, number>;
  edges: Array<{ from: GraphNode; to: GraphNode }>;
}
