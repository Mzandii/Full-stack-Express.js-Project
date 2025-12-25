import L from 'leaflet';

export const displayMap = (locations) => {
  // Check if we have locations to center the map
  if (locations && locations.length > 0) {
    // Create array to store all marker coordinates
    const markerCoords = [];

    // Create map with a temporary center (we'll adjust it later)
    const map = L.map('map', {
      zoomControl: false, // Hide zoom controls
      scrollWheelZoom: false, // Disable mouse wheel zoom
      doubleClickZoom: false, // Disable double-click zoom
      boxZoom: false, // Disable shift-drag to zoom
      keyboard: false, // Disable keyboard navigation
      dragging: true, // Keep dragging enabled (optional)
    }).setView([0, 0], 2); // Temporary center

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    // Add markers for each location and collect coordinates
    locations.forEach((location) => {
      const [lng, lat] = location.coordinates;
      const markerLatLng = [lat, lng];

      // Store coordinate for bounds calculation
      markerCoords.push(markerLatLng);

      L.marker(markerLatLng)
        .addTo(map)
        .bindPopup(`<p>Day ${location.day}: ${location.description}</p>`);
    });

    // Fit map to show all markers with some padding
    if (markerCoords.length > 0) {
      const group = new L.featureGroup(
        markerCoords.map((coord) => L.marker(coord)),
      );
      map.fitBounds(group.getBounds(), { padding: [20, 20] });
    }
  } else {
    // Fallback if no locations
    const map = L.map('map').setView([51.505, -0.09], 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
  }
};

// Initialize map when DOM is loaded
export const initMap = () => {
  const mapElement = document.getElementById('map');

  if (mapElement) {
    const locations = JSON.parse(mapElement.dataset.locations);
    console.log(locations);
    displayMap(locations);
  }
};
