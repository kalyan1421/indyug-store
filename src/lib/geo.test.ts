import { describe, expect, it } from "vitest";
import { addressFromOsm, directionsUrl, nearHyderabad, validPin } from "./geo";

describe("validPin", () => {
  it("accepts and rounds an Indian location", () => {
    expect(validPin("17.35012345", 78.5512)).toEqual({ lat: 17.350123, lng: 78.5512 });
  });
  it.each([
    [51.5, -0.1],
    ["x", 78],
    [null, null],
    [17.3, 120],
  ])("rejects %s, %s", (a, b) => expect(validPin(a, b)).toBeNull());
});

describe("nearHyderabad", () => {
  it("knows L.B. Nagar from Mumbai", () => {
    expect(nearHyderabad({ lat: 17.3457, lng: 78.5522 })).toBe(true);
    expect(nearHyderabad({ lat: 19.076, lng: 72.8777 })).toBe(false);
  });
});

describe("addressFromOsm", () => {
  it("builds the address line and pincode", () => {
    expect(
      addressFromOsm({ house_number: "4-5", road: "Road No. 2", suburb: "Kothapet", city_district: "L.B. Nagar", city: "Hyderabad", postcode: "500 035" }),
    ).toEqual({ address: "4-5, Road No. 2, Kothapet, L.B. Nagar, Hyderabad", pincode: "500035", area: "Kothapet" });
  });
  it("leaves out administrative names", () => {
    expect(
      addressFromOsm({ road: "Vijayawada Highway", suburb: "Bhoolaxmi Colony", city_district: "Greater Hyderabad Municipal Corporation East Zone", city: "Hyderabad", postcode: "500074" })
        .address,
    ).toBe("Vijayawada Highway, Bhoolaxmi Colony, Hyderabad");
  });

  it("copes with sparse results", () => {
    expect(addressFromOsm({ city_district: "Saroornagar", postcode: "Hyderabad" })).toEqual({ address: "Saroornagar", pincode: null, area: "Saroornagar" });
  });
});

describe("directionsUrl", () => {
  it("links Google Maps directions to the pin", () => {
    expect(directionsUrl({ lat: 17.3501, lng: 78.5512 })).toBe("https://www.google.com/maps/dir/?api=1&destination=17.3501,78.5512");
  });
});
