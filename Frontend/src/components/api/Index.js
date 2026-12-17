import { Country, State, City } from "country-state-city";

// Location lookups are served from the bundled country-state-city dataset (no network calls).
export const fetchCountries = async () =>
  Country.getAllCountries().map((c) => ({ id: c.isoCode, name: c.name, iso2: c.isoCode }));

export const fetchStates = async (countryCode) =>
  State.getStatesOfCountry(countryCode).map((s) => ({ id: s.isoCode, name: s.name, iso2: s.isoCode }));

export const fetchCities = async (countryCode, stateCode) =>
  City.getCitiesOfState(countryCode, stateCode).map((c) => ({ id: c.name, name: c.name }));
