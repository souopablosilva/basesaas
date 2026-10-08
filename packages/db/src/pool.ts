/** Railway / processo longo: um pool por instância. */
export function postgresPoolOptions() {
  return {
    max: 8,
    prepare: false as const,
    idle_timeout: 20,
    connect_timeout: 15,
  };
}
