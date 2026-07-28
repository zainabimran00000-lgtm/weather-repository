(function(){
  const cityInput = document.getElementById('cityInput');
  const searchBtn = document.getElementById('searchBtn');
  const hint = document.getElementById('hint');
  const loadingBar = document.getElementById('loadingBar');

  const emptyState = document.getElementById('emptyState');
  const faultState = document.getElementById('faultState');
  const faultMsg = document.getElementById('faultMsg');
  const result = document.getElementById('result');

  const needle = document.getElementById('needle');
  const tempValue = document.getElementById('tempValue');
  const cityName = document.getElementById('cityName');
  const cityCountry = document.getElementById('cityCountry');
  const condIcon = document.getElementById('condIcon');
  const condValue = document.getElementById('condValue');
  const humidValue = document.getElementById('humidValue');
  const windValue = document.getElementById('windValue');
  const lastReading = document.getElementById('lastReading');
  const clockEl = document.getElementById('clock');

  function tickClock(){
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  }
  tickClock();
  setInterval(tickClock, 1000 * 30);

  // WMO weather code -> { label, icon }
  function decodeWeatherCode(code){
    const map = {
      0: ['Clear sky', '☀️'],
      1: ['Mainly clear', '🌤️'],
      2: ['Partly cloudy', '⛅'],
      3: ['Overcast', '☁️'],
      45: ['Fog', '🌫️'],
      48: ['Icy fog', '🌫️'],
      51: ['Light drizzle', '🌦️'],
      53: ['Drizzle', '🌦️'],
      55: ['Dense drizzle', '🌧️'],
      56: ['Freezing drizzle', '🌧️'],
      57: ['Freezing drizzle', '🌧️'],
      61: ['Light rain', '🌧️'],
      63: ['Rain', '🌧️'],
      65: ['Heavy rain', '🌧️'],
      66: ['Freezing rain', '🌧️'],
      67: ['Freezing rain', '🌧️'],
      71: ['Light snow', '🌨️'],
      73: ['Snow', '🌨️'],
      75: ['Heavy snow', '❄️'],
      77: ['Snow grains', '❄️'],
      80: ['Light showers', '🌦️'],
      81: ['Showers', '🌧️'],
      82: ['Violent showers', '⛈️'],
      85: ['Snow showers', '🌨️'],
      86: ['Heavy snow showers', '❄️'],
      95: ['Thunderstorm', '⛈️'],
      96: ['Thunderstorm, hail', '⛈️'],
      99: ['Thunderstorm, hail', '⛈️']
    };
    return map[code] || ['Unknown', '❔'];
  }

  function setLoading(isLoading){
    searchBtn.disabled = isLoading;
    loadingBar.classList.toggle('hidden', !isLoading);
    if(isLoading){
      hint.textContent = 'Taking a reading…';
      hint.classList.remove('fault');
    }
  }

  function showEmpty(){
    emptyState.classList.remove('hidden');
    faultState.classList.add('hidden');
    result.classList.add('hidden');
  }
  function showFault(message){
    emptyState.classList.add('hidden');
    faultState.classList.remove('hidden');
    result.classList.add('hidden');
    faultMsg.textContent = message;
    hint.textContent = 'No reading taken.';
    hint.classList.add('fault');
  }
  function showResult(){
    emptyState.classList.add('hidden');
    faultState.classList.add('hidden');
    result.classList.remove('hidden');
  }

  // needle: map temp range -40..50 to rotation -90..90 deg
  function setNeedle(temp){
    const clamped = Math.max(-40, Math.min(50, temp));
    const pct = (clamped + 40) / 90; // 0..1
    const deg = -90 + pct * 180;
    needle.style.transform = 'rotate(' + deg + 'deg)';
  }

  async function fetchWeather(city){
    setLoading(true);

    try{
      // 1. Geocode city name
      const geoRes = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(city) + '&count=1&language=en&format=json');
      if(!geoRes.ok) throw new Error('geocode-failed');
      const geoData = await geoRes.json();

      if(!geoData.results || geoData.results.length === 0){
        setLoading(false);
        showFault('No station found for "' + city + '". Check the spelling and try again.');
        return;
      }

      const place = geoData.results[0];
      const { latitude, longitude, name, country, admin1 } = place;

      // 2. Fetch current weather
      const wRes = await fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=' + latitude +
        '&longitude=' + longitude +
        '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
        '&timezone=auto'
      );
      if(!wRes.ok) throw new Error('forecast-failed');
      const wData = await wRes.json();

      if(!wData.current){
        setLoading(false);
        showFault('The station at "' + city + '" did not return a reading.');
        return;
      }

      const cur = wData.current;
      const [condLabel, icon] = decodeWeatherCode(cur.weather_code);

      // Populate DOM
      tempValue.textContent = Math.round(cur.temperature_2m);
      cityName.textContent = name;
      cityCountry.textContent = [admin1, country].filter(Boolean).join(', ');
      condIcon.textContent = icon;
      condValue.textContent = condLabel;
      humidValue.textContent = Math.round(cur.relative_humidity_2m) + '%';
      windValue.textContent = Math.round(cur.wind_speed_10m) + ' km/h';
      lastReading.textContent = 'Read at ' + cur.time.slice(11,16);

      setNeedle(cur.temperature_2m);
      setLoading(false);
      hint.textContent = 'Reading complete.';
      hint.classList.remove('fault');
      showResult();

    } catch(err){
      setLoading(false);
      showFault('Could not reach the weather network. Check your connection and try again.');
    }
  }

  function handleSearch(){
    const city = cityInput.value.trim();
    if(!city){
      hint.textContent = 'Enter a city name first.';
      hint.classList.add('fault');
      cityInput.focus();
      return;
    }
    fetchWeather(city);
  }

  searchBtn.addEventListener('click', handleSearch);
  cityInput.addEventListener('keydown', function(e){
    if(e.key === 'Enter') handleSearch();
  });

  showEmpty();
})();
