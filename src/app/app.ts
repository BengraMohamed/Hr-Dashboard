import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  // هل قائمة الجوال مفتوحة؟
  menuOpen = signal(false);

  menu = [
  { path: 'dashboard',     label: 'Dashboard',     icon: '📊', ready: true },
  { path: 'companies',     label: 'Companies',     icon: '🏢', ready: true },
  { path: 'departments',   label: 'Departments',   icon: '🏬', ready: true },
  { path: 'employees',     label: 'Employees',     icon: '👥', ready: true },
  { path: 'job-positions', label: 'Job Positions', icon: '💼', ready: true },
  { path: 'candidates',    label: 'Candidates',    icon: '🧑‍💻', ready: true },
  { path: 'applications',  label: 'Applications',  icon: '📄', ready: true }
];

  toggleMenu() {
    this.menuOpen.update(open => !open);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }
}