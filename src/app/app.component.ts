import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

type EndpointType = 'current' | 'forecast' | 'historical' | 'timeseries';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private readonly http = inject(HttpClient);
  private readonly weatherStackBaseUrl = 'https://api.weatherstack.com';
  endpoint: EndpointType = 'current';
  accessKey = '';
  locationQuery = 'New York';
  units = 'm';
  language = 'en';
  forecastDays = 7;
  historicalDate = '2024-12-01';
  historicalStartDate = '2024-12-01';
  historicalEndDate = '2024-12-03';
  ipstackAccessKey = '';
  loading = false;
  requesterLoading = false;
  requesterError = '';
  error = '';
  activeTheme = 'theme-clear';
  weatherResponse: any = null;
  requesterInfo: any = null;

  fetchWeather(): void {
    if (!this.accessKey.trim()) {
      this.error = 'Please provide a Weatherstack access key.';
      return;
    }

    this.loading = true;
    this.error = '';

    const endpointPath =
      this.endpoint === 'current'
        ? '/current'
        : this.endpoint === 'forecast'
          ? '/forecast'
          : this.endpoint === 'historical'
            ? '/historical'
            : '/historical';
    let params = new HttpParams()
      .set('access_key', this.accessKey.trim())
      .set('query', this.locationQuery.trim() || 'New York')
      .set('units', this.units)
      .set('language', this.language);

    if (this.endpoint === 'forecast') {
      params = params.set('forecast_days', String(this.forecastDays));
    } else if (this.endpoint === 'historical') {
      params = params.set('historical_date', this.historicalDate);
    } else if (this.endpoint === 'timeseries') {
      params = params
        .set('historical_date_start', this.historicalStartDate)
        .set('historical_date_end', this.historicalEndDate);
    }

    this.http.get(`${this.weatherStackBaseUrl}${endpointPath}`, { params }).subscribe({
      next: (response: any) => {
        this.weatherResponse = response;
        this.loading = false;
        if (response?.error?.info) {
          this.error = response.error.info;
          return;
        }
        this.updateThemeFromResponse(response);
      },
      error: () => {
        this.loading = false;
        this.error = 'Unable to fetch weather data right now.';
      }
    });
  }

  fetchRequesterLocation(): void {
    this.requesterLoading = true;
    this.requesterError = '';
    const ipstackKey = this.ipstackAccessKey.trim();
    const request$ = ipstackKey
      ? this.http.get('https://api.ipstack.com/check', { params: new HttpParams().set('access_key', ipstackKey) })
      : this.accessKey.trim()
        ? this.http.get(`${this.weatherStackBaseUrl}/current`, {
          params: new HttpParams().set('access_key', this.accessKey.trim()).set('query', 'fetch:ip')
        })
        : null;

    if (!request$) {
      this.requesterLoading = false;
      this.requesterError = 'Provide ipstack key or Weatherstack key to fetch requester details.';
      return;
    }

    request$.subscribe({
      next: (response) => {
        this.requesterInfo = response;
        this.requesterLoading = false;
      },
      error: () => {
        this.requesterLoading = false;
        this.requesterError = 'Unable to fetch requester details.';
      }
    });
  }

  themeLabel(): string {
    return this.activeTheme.replace('theme-', '').toUpperCase();
  }

  private updateThemeFromResponse(response: any): void {
    const description = (response?.current?.weather_descriptions?.[0] ||
      response?.forecast?.[Object.keys(response?.forecast || {})[0]]?.weather_descriptions?.[0] ||
      '').toLowerCase();

    if (description.includes('rain') || description.includes('drizzle')) {
      this.activeTheme = 'theme-rain';
    } else if (description.includes('cloud') || description.includes('overcast')) {
      this.activeTheme = 'theme-cloud';
    } else if (description.includes('storm') || description.includes('thunder')) {
      this.activeTheme = 'theme-storm';
    } else if (description.includes('snow') || description.includes('blizzard')) {
      this.activeTheme = 'theme-snow';
    } else if (description.includes('mist') || description.includes('fog') || description.includes('haze')) {
      this.activeTheme = 'theme-mist';
    } else {
      this.activeTheme = 'theme-clear';
    }
  }
}
