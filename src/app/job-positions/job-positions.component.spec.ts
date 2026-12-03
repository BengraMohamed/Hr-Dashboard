import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobPositionsComponent } from './job-positions.component';

describe('JobPositionsComponent', () => {
  let component: JobPositionsComponent;
  let fixture: ComponentFixture<JobPositionsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobPositionsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(JobPositionsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
