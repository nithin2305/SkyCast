import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should default endpoint to current', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.endpoint).toEqual('current');
  });

  it('should render SkyCast header', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('SkyCast');
  });

  it('should require Weatherstack key before fetching weather', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.accessKey = '';

    app.fetchWeather();

    expect(app.error).toContain('Weatherstack access key');
  });

  it('should use historical endpoint for time-series requests and update theme', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.accessKey = 'demo-key';
    app.endpoint = 'timeseries';
    app.historicalStartDate = '2024-12-01';
    app.historicalEndDate = '2024-12-03';

    app.fetchWeather();

    const req = httpMock.expectOne((request) => request.url.endsWith('/historical'));
    expect(req.request.params.get('historical_date_start')).toBe('2024-12-01');
    expect(req.request.params.get('historical_date_end')).toBe('2024-12-03');
    req.flush({ current: { weather_descriptions: ['Light rain'] } });
    expect(app.activeTheme).toBe('theme-rain');
  });

  it('should show requester error when neither key is provided', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.accessKey = '';
    app.ipstackAccessKey = '';

    app.fetchRequesterLocation();

    expect(app.requesterError).toContain('Provide ipstack key or Weatherstack key');
  });
});
