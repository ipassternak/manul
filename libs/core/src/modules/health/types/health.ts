export interface OnApplicationHealthCheck {
  onApplicationHealthCheck(): Promise<true>;
}

export interface OnApplicationReadinessCheck {
  onApplicationReadinessCheck(): Promise<boolean>;
}
