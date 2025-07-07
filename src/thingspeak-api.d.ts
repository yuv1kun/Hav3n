/**
 * TypeScript declarations for ThingSpeak API
 */

export interface ThingSpeakFeed {
  created_at: string;
  field1?: string | number;
  field2?: string | number;
  field3?: string | number;
  field4?: string | number;
  field5?: string | number;
  field6?: string | number;
  [key: string]: any;
}

export interface SensorReading {
  timestamp: Date;
  temperature: number;
  humidity: number;
  gasValue: number;
  flameStatus: boolean;
  waterLevel: number;
  vibrationStatus: boolean;
}

export interface ChartData {
  labels: string[];
  values: number[];
}

export function fetchThingSpeakData(results?: number): Promise<ThingSpeakFeed[]>;
export function getLatestReading(): Promise<SensorReading | null>;
export function formatChartData(feeds: ThingSpeakFeed[], fieldName: string): ChartData;
