import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CertificateService } from '../../services/certificate.service';
import { LetterService } from '../../services/letter.service';
import { LetterSectionComponent } from '../../components/letter-section/letter-section.component';
import {
  Certificate,
  DashboardStats,
  Instructor,
  LetterStats,
  ProgramDuration,
  ResetRequest,
  User
} from '../../models/certificate.model';

type SidebarSection =
  | 'certificates'
  | 'offer_training'
  | 'offer_stipend'
  | 'experience'
  | 'requests'
  | 'team';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LetterSectionComponent],
  template: `
    <div class="min-h-[calc(100vh-4rem)] flex bg-slate-100 relative">

      <!-- FULL-HEIGHT COLLAPSIBLE LEFT SIDEBAR -->
      <aside class="bg-[#0b2239] text-white border-r border-slate-800 flex flex-col shrink-0 transition-all duration-300 relative select-none"
             [ngClass]="sidebarOpen() ? 'w-64' : 'w-[72px]'">

        <!-- Arrow Toggle Button on Sidebar Right Edge -->
        <button type="button"
                (click)="toggleSidebar()"
                [title]="sidebarOpen() ? 'Collapse Sidebar' : 'Expand Sidebar'"
                class="w-7 h-7 rounded-full bg-white text-[#0b2239] border border-slate-300 shadow-lg flex items-center justify-center hover:bg-amber-400 hover:border-amber-400 transition-colors absolute -right-3.5 top-5 z-20 cursor-pointer">
          @if (sidebarOpen()) {
            <!-- Left Arrow (Close) -->
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7"/>
            </svg>
          } @else {
            <!-- Right Arrow (Open) -->
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/>
            </svg>
          }
        </button>

        <!-- Executive User Profile -->
        <div class="p-4 border-b border-slate-700/70 bg-gradient-to-b from-[#071626] to-[#0b2239]">
          <div class="flex items-center gap-3" [ngClass]="{'justify-center': !sidebarOpen()}">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 flex items-center justify-center font-black text-base shadow shrink-0">
              {{ auth.currentUser()?.name?.charAt(0)?.toUpperCase() || 'R' }}
            </div>
            @if (sidebarOpen()) {
              <div class="min-w-0">
                <div class="font-bold text-sm truncate flex items-center gap-1.5">
                  <span>{{ auth.currentUser()?.name }}</span>
                  <span class="text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase"
                        [ngClass]="auth.isSuperAdmin() ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/30' : 'bg-amber-500/30 text-amber-200 border border-amber-400/30'">
                    {{ auth.currentUser()?.role }}
                  </span>
                </div>
                <div class="text-[11px] text-slate-300 truncate mt-0.5" [title]="auth.currentUser()?.designation || ''">
                  {{ auth.currentUser()?.designation }}
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Sidebar Navigation -->
        <nav class="p-2.5 space-y-1 text-xs font-semibold flex-1 overflow-y-auto">
          @if (sidebarOpen()) {
            <div class="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Credentials & Letters
            </div>
          }

          <button type="button"
                  (click)="activeSection.set('certificates')"
                  [title]="'Certificates (' + (stats()?.total ?? certificates().length) + ')'"
                  class="w-full flex items-center rounded-xl transition-all py-2.5"
                  [ngClass]="[
                    sidebarOpen() ? 'justify-between px-3' : 'justify-center px-2 relative',
                    activeSection() === 'certificates' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-200 hover:bg-white/10'
                  ]">
            <span class="flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>
              @if (sidebarOpen()) { <span>Certificates</span> }
            </span>
            @if (sidebarOpen()) {
              <span class="px-2 py-0.5 rounded-full text-[10px] bg-black/25">{{ stats()?.total ?? certificates().length }}</span>
            }
          </button>

          <button type="button"
                  (click)="activeSection.set('offer_training')"
                  [title]="'Offer Letters (' + (letterStats()?.offer_training ?? 0) + ')'"
                  class="w-full flex items-center rounded-xl transition-all py-2.5"
                  [ngClass]="[
                    sidebarOpen() ? 'justify-between px-3' : 'justify-center px-2',
                    activeSection() === 'offer_training' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-200 hover:bg-white/10'
                  ]">
            <span class="flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              @if (sidebarOpen()) { <span>Offer Letters</span> }
            </span>
            @if (sidebarOpen()) {
              <span class="px-2 py-0.5 rounded-full text-[10px] bg-black/25">{{ letterStats()?.offer_training ?? 0 }}</span>
            }
          </button>

          <button type="button"
                  (click)="activeSection.set('offer_stipend')"
                  [title]="'Stipend Offer Letters (' + (letterStats()?.offer_stipend ?? 0) + ')'"
                  class="w-full flex items-center rounded-xl transition-all py-2.5"
                  [ngClass]="[
                    sidebarOpen() ? 'justify-between px-3' : 'justify-center px-2',
                    activeSection() === 'offer_stipend' ? 'bg-amber-600 text-white shadow-md' : 'text-slate-200 hover:bg-white/10'
                  ]">
            <span class="flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
              @if (sidebarOpen()) { <span>Stipend Offer Letters</span> }
            </span>
            @if (sidebarOpen()) {
              <span class="px-2 py-0.5 rounded-full text-[10px] bg-black/25">{{ letterStats()?.offer_stipend ?? 0 }}</span>
            }
          </button>

          <button type="button"
                  (click)="activeSection.set('experience')"
                  [title]="'Experience Letters (' + (letterStats()?.experience ?? 0) + ')'"
                  class="w-full flex items-center rounded-xl transition-all py-2.5"
                  [ngClass]="[
                    sidebarOpen() ? 'justify-between px-3' : 'justify-center px-2',
                    activeSection() === 'experience' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-200 hover:bg-white/10'
                  ]">
            <span class="flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              @if (sidebarOpen()) { <span>Experience Letters</span> }
            </span>
            @if (sidebarOpen()) {
              <span class="px-2 py-0.5 rounded-full text-[10px] bg-black/25">{{ letterStats()?.experience ?? 0 }}</span>
            }
          </button>

          @if (sidebarOpen()) {
            <div class="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Administration
            </div>
          } @else {
            <div class="my-2 border-t border-slate-700/70"></div>
          }

          <button type="button"
                  (click)="activeSection.set('requests')"
                  title="Reset Requests"
                  class="w-full flex items-center rounded-xl transition-all py-2.5 relative"
                  [ngClass]="[
                    sidebarOpen() ? 'justify-between px-3' : 'justify-center px-2',
                    activeSection() === 'requests' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-200 hover:bg-white/10'
                  ]">
            <span class="flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
              @if (sidebarOpen()) { <span>Reset Requests</span> }
            </span>
            @if (pendingRequestsCount() > 0) {
              @if (sidebarOpen()) {
                <span class="bg-red-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  {{ pendingRequestsCount() }}
                </span>
              } @else {
                <span class="w-2.5 h-2.5 rounded-full bg-red-500 absolute top-1.5 right-2.5"></span>
              }
            }
          </button>

          <button type="button"
                  (click)="activeSection.set('team')"
                  title="Leadership & Settings"
                  class="w-full flex items-center rounded-xl transition-all py-2.5"
                  [ngClass]="[
                    sidebarOpen() ? 'justify-between px-3' : 'justify-center px-2',
                    activeSection() === 'team' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-200 hover:bg-white/10'
                  ]">
            <span class="flex items-center gap-2.5">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
              @if (sidebarOpen()) { <span>Leadership & Settings</span> }
            </span>
          </button>

          <div class="pt-3 border-t border-slate-700/70">
            <a routerLink="/verify" target="_blank"
               title="Open Public Verify Portal"
               class="w-full flex items-center gap-2.5 rounded-xl text-emerald-300 hover:bg-white/10 transition-all py-2.5"
               [ngClass]="sidebarOpen() ? 'px-3' : 'justify-center px-2'">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
              @if (sidebarOpen()) { <span>Public Verify Portal</span> }
            </a>
          </div>
        </nav>
      </aside>

      <!-- MAIN FLUID CONTENT AREA -->
      <div class="flex-1 min-w-0 p-5 sm:p-7 space-y-6">

        <!-- SECTION 1: CERTIFICATES -->
        @if (activeSection() === 'certificates') {
          <div class="space-y-5 animate-fade-in">
            <!-- Header Banner -->
            <div class="bg-gradient-to-r from-slate-900 via-[#0f2b48] to-slate-900 rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-slate-700">
              <div>
                <h1 class="text-2xl font-black brand-font tracking-tight">Internship Completion Certificates</h1>
                <p class="text-xs sm:text-sm text-slate-300 mt-1">
                  Generate verified completion certificates with QR code & dual signatures.
                </p>
              </div>
              <button (click)="openGenerateModal()" class="btn btn-gold py-2.5 px-5 text-xs font-bold shadow-lg flex items-center gap-2 whitespace-nowrap">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                <span>+ Generate Certificate</span>
              </button>
            </div>

            <!-- Metric Stat Cards -->
            @if (stats(); as s) {
              <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div class="glass-card p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div class="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Issued</div>
                  <div class="text-2xl font-black text-slate-900 mt-1">{{ s.total }}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">Certificates</div>
                </div>

                <div class="glass-card p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div class="text-xs text-emerald-600 font-bold uppercase tracking-wider">Active Valid</div>
                  <div class="text-2xl font-black text-emerald-700 mt-1">{{ s.valid }}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">Publicly verifiable</div>
                </div>

                <div class="glass-card p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div class="text-xs text-blue-600 font-bold uppercase tracking-wider">Total Downloads</div>
                  <div class="text-2xl font-black text-blue-800 mt-1">{{ s.totalDownloads }}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">By students</div>
                </div>

                <div class="glass-card p-4 rounded-xl border border-slate-200 shadow-sm" [ngClass]="{'border-red-300 bg-red-50/40': s.limitReached > 0}">
                  <div class="text-xs text-red-600 font-bold uppercase tracking-wider">Limit Reached (2/2)</div>
                  <div class="text-2xl font-black text-red-700 mt-1">{{ s.limitReached }}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">Require Admin Reset</div>
                </div>

                <div class="glass-card p-4 rounded-xl border border-slate-200 shadow-sm" [ngClass]="{'border-amber-300 bg-amber-50/40': s.pendingRequests > 0}">
                  <div class="text-xs text-amber-700 font-bold uppercase tracking-wider">Reset Requests</div>
                  <div class="text-2xl font-black text-amber-800 mt-1">{{ s.pendingRequests }}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">Pending review</div>
                </div>
              </div>
            }

            <!-- Filters Bar -->
            <div class="glass-card p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-3 items-center justify-between">
              <div class="w-full md:w-80 relative">
                <input type="text"
                       [(ngModel)]="searchTerm"
                       (ngModelChange)="onFilterChange()"
                       placeholder="Search student, cert no, program..."
                       class="form-control text-xs pl-9 py-2">
                <span class="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                </span>
              </div>

              <div class="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <select [(ngModel)]="filterType" (change)="onFilterChange()" class="form-control text-xs py-2 w-auto">
                  <option value="">All Durations</option>
                  @for (duration of internshipDurations; track duration.value) {
                    <option [value]="duration.value">{{ duration.value }}</option>
                  }
                </select>

                <select [(ngModel)]="filterInstructor" (change)="onFilterChange()" class="form-control text-xs py-2 w-auto">
                  <option value="">All Instructors</option>
                  @for (name of allInstructorNames(); track name) {
                    <option [value]="name">{{ name }}</option>
                  }
                </select>

                <select [(ngModel)]="filterStatus" (change)="onFilterChange()" class="form-control text-xs py-2 w-auto">
                  <option value="">All Statuses</option>
                  <option value="valid">Valid</option>
                  <option value="revoked">Revoked</option>
                </select>

                <button (click)="loadCertificates()" class="btn btn-secondary text-xs py-2 px-3" title="Refresh List">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                </button>
              </div>
            </div>

            <!-- Table of Certificates -->
            <div class="glass-card rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-100 text-slate-700 uppercase tracking-wider font-bold border-b border-slate-200">
                      <th class="p-3.5">Cert Number</th>
                      <th class="p-3.5">Student Details</th>
                      <th class="p-3.5">Program & Duration</th>
                      <th class="p-3.5">Taught By</th>
                      <th class="p-3.5">Issued By</th>
                      <th class="p-3.5">Completion Date</th>
                      <th class="p-3.5">Download Status</th>
                      <th class="p-3.5">Status</th>
                      <th class="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200 bg-white">
                    @for (cert of certificates(); track cert.id) {
                      <tr class="hover:bg-slate-50 transition-colors">
                        <td class="p-3.5 font-mono font-bold text-blue-900">
                          <a [routerLink]="['/verify', cert.verification_token]" target="_blank" class="hover:underline flex items-center gap-1">
                            <span>{{ cert.certificate_number }}</span>
                            <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                          </a>
                        </td>

                        <td class="p-3.5">
                          <div class="font-bold text-slate-900 text-sm">{{ cert.student_name }}</div>
                          @if (cert.student_email) {
                            <div class="text-[11px] text-slate-500">{{ cert.student_email }}</div>
                          }
                        </td>

                        <td class="p-3.5">
                          <div class="font-medium text-slate-800 line-clamp-1" [title]="cert.program_name">{{ cert.program_name }}</div>
                          <span class="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                            {{ cert.certificate_type }}
                          </span>
                        </td>

                        <td class="p-3.5">
                          @if (cert.instructor_name) {
                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">
                              {{ cert.instructor_name }}
                            </span>
                          } @else {
                            <span class="text-slate-400">—</span>
                          }
                        </td>

                        <td class="p-3.5 text-slate-600">
                          <div class="font-semibold">{{ cert.issued_by_name || 'Executive Lead' }}</div>
                          <div class="text-[10px] text-slate-400 capitalize">{{ cert.issued_by_role }}</div>
                        </td>

                        <td class="p-3.5 text-slate-600">
                          {{ cert.completion_date | date:'mediumDate' }}
                        </td>

                        <td class="p-3.5">
                          @if (cert.download_count >= cert.max_downloads) {
                            <div class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full badge-danger-limit text-[11px]">
                              <span>{{ cert.download_count }}/{{ cert.max_downloads }} (Limit Reached)</span>
                            </div>
                          } @else {
                            <div class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full badge-available text-[11px]">
                              <span>{{ cert.download_count }}/{{ cert.max_downloads }} Used</span>
                            </div>
                          }
                        </td>

                        <td class="p-3.5">
                          <span class="badge" [ngClass]="cert.status === 'valid' ? 'badge-valid' : 'badge-revoked'">
                            {{ cert.status }}
                          </span>
                        </td>

                        <td class="p-3.5 text-right whitespace-nowrap">
                          <div class="flex items-center justify-end gap-1.5">
                            <button (click)="resetDownloadCount(cert)"
                                    title="Reset Downloads to 0"
                                    class="p-1.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors">
                              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                            </button>

                            <button (click)="downloadPdfAsAdmin(cert)"
                                    title="Download Certificate PDF (Admin)"
                                    class="p-1.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors">
                              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                            </button>

                            <button (click)="toggleCertStatus(cert)"
                                    [title]="cert.status === 'valid' ? 'Revoke Certificate' : 'Reactivate Certificate'"
                                    class="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors">
                              @if (cert.status === 'valid') {
                                <svg class="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
                              } @else {
                                <svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                              }
                            </button>

                            @if (auth.isSuperAdmin()) {
                              <button (click)="deleteCert(cert)"
                                      title="Delete Permanently (SuperAdmin)"
                                      class="p-1.5 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                              </button>
                            }
                          </div>
                        </td>
                      </tr>
                    } @empty {
                      <tr>
                        <td colspan="9" class="p-8 text-center text-slate-400">
                          No certificates found matching your query.
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        }

        <!-- SECTION 2, 3, 4: OFFER LETTERS / STIPEND OFFER LETTERS / EXPERIENCE LETTERS -->
        @if (activeSection() === 'offer_training' || activeSection() === 'offer_stipend' || activeSection() === 'experience') {
          <app-letter-section
            [letterType]="activeLetterType()"
            [durations]="durations()"
            [instructors]="instructors()"
            [allInstructorNames]="allInstructorNames()"
            [signatorySummary]="signatorySummary()"
            (lettersChanged)="loadLetterStats()">
          </app-letter-section>
        }

        <!-- SECTION 5: DOWNLOAD RESET REQUESTS -->
        @if (activeSection() === 'requests') {
          <div class="space-y-4 animate-fade-in">
            <div class="glass-card p-5 rounded-xl border border-slate-200">
              <h2 class="text-lg font-black text-slate-900 brand-font">Student Certificate Download Reset Requests</h2>
              <p class="text-xs text-slate-500 mt-1">
                Students whose certificate download count reached the 2-download limit can request a reset. Approving resets their counter to 0.
              </p>
            </div>

            <div class="glass-card rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 uppercase tracking-wider font-bold border-b border-slate-200">
                    <th class="p-3.5">Date</th>
                    <th class="p-3.5">Certificate #</th>
                    <th class="p-3.5">Student</th>
                    <th class="p-3.5">Reason Submitted</th>
                    <th class="p-3.5">Status</th>
                    <th class="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 bg-white">
                  @for (req of resetRequests(); track req.id) {
                    <tr class="hover:bg-slate-50 transition-colors">
                      <td class="p-3.5 text-slate-500 whitespace-nowrap">{{ req.created_at | date:'short' }}</td>
                      <td class="p-3.5 font-mono font-bold text-blue-900">{{ req.certificate_number }}</td>
                      <td class="p-3.5">
                        <div class="font-bold text-slate-900">{{ req.student_name }}</div>
                        <div class="text-[11px] text-slate-500">{{ req.student_email || 'No email provided' }}</div>
                      </td>
                      <td class="p-3.5 max-w-xs text-slate-700 italic">"{{ req.reason }}"</td>
                      <td class="p-3.5">
                        <span class="badge" [ngClass]="req.status === 'approved' ? 'badge-valid' : (req.status === 'rejected' ? 'badge-revoked' : 'badge-admin')">
                          {{ req.status }}
                        </span>
                      </td>
                      <td class="p-3.5 text-right whitespace-nowrap">
                        @if (req.status === 'pending') {
                          <div class="flex items-center justify-end gap-2">
                            <button (click)="approveReset(req)" class="btn btn-success text-xs py-1 px-3 font-bold">
                              Approve & Reset to 0
                            </button>
                            <button (click)="rejectReset(req)" class="btn btn-secondary text-xs py-1 px-2.5">
                              Reject
                            </button>
                          </div>
                        } @else {
                          <span class="text-slate-400 text-xs">Resolved by {{ req.resolved_by_name || 'Admin' }}</span>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="6" class="p-8 text-center text-slate-400">
                        No reset requests submitted yet.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- SECTION 6: LEADERSHIP & DYNAMIC DURATIONS -->
        @if (activeSection() === 'team') {
          <div class="space-y-6 animate-fade-in">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              @for (member of team(); track member.id) {
                <div class="glass-card p-6 rounded-2xl border-2 shadow-md relative overflow-hidden"
                     [ngClass]="member.role === 'superadmin' ? 'border-indigo-200' : 'border-amber-200'">
                  <div class="flex items-center gap-4">
                    <div class="w-16 h-16 rounded-2xl text-white flex items-center justify-center text-2xl font-black shadow-lg"
                         [ngClass]="member.role === 'superadmin' ? 'bg-gradient-to-br from-indigo-600 to-blue-800' : 'bg-gradient-to-br from-amber-600 to-orange-700'">
                      {{ member.name.charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <div class="flex items-center gap-2">
                        <h3 class="text-xl font-black text-slate-900">{{ member.name }}</h3>
                        <span class="badge text-[10px]" [ngClass]="member.role === 'superadmin' ? 'badge-superadmin' : 'badge-admin'">
                          {{ member.role }}
                        </span>
                      </div>
                      <div class="text-sm font-bold text-amber-700">{{ member.designation }}</div>
                      <div class="text-xs text-slate-500 mt-0.5">Raventiq Technologies</div>
                    </div>
                  </div>

                  <div class="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-600 space-y-1">
                    <div><strong>Email:</strong> {{ member.email }}</div>
                    @if (member.phone) {
                      <div><strong>Phone:</strong> {{ member.phone }}</div>
                    }
                    <div><strong>Signature Title:</strong> {{ member.signature_title || member.designation }}</div>
                    <div class="flex items-center gap-2 pt-1">
                      <strong>Signature Preview:</strong>
                      @if (member.signature_image) {
                        <img [src]="'/' + member.signature_image" [alt]="member.name + ' Signature'" class="h-10 object-contain">
                      } @else {
                        <span class="signature-font text-2xl text-blue-900">{{ member.name }}</span>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>

            <!-- Dynamic Program Durations Manager -->
            <div class="glass-card p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <h3 class="text-base font-bold text-slate-900">Dynamic Training / Internship Durations</h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  These durations populate the Offer Letter, Stipend Offer Letter, and Experience Letter dropdowns.
                </p>
              </div>

              <div class="flex flex-wrap gap-2">
                @for (dur of durations(); track dur.id) {
                  <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800">
                    <span>{{ dur.label }}</span>
                    @if (auth.isSuperAdmin()) {
                      <button (click)="removeDuration(dur)" class="text-red-500 hover:text-red-700 font-bold" title="Remove">×</button>
                    }
                  </span>
                }
              </div>

              <form (ngSubmit)="onAddDuration()" class="flex flex-col sm:flex-row gap-2 max-w-md pt-1">
                <input type="text" [(ngModel)]="newDurationLabel" name="newDurationLabel" placeholder="e.g. 3 Months or 45 Days" required class="form-control text-xs">
                <button type="submit" [disabled]="!newDurationLabel.trim()" class="btn btn-primary text-xs whitespace-nowrap">+ Add Duration</button>
              </form>
            </div>

            <!-- SuperAdmin Admin Creation Form -->
            @if (auth.isSuperAdmin()) {
              <div class="glass-card p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 class="text-base font-bold text-slate-900">Create Administrative Account (SuperAdmin Only)</h3>
                <form (ngSubmit)="onCreateAdmin()" class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input type="text" [(ngModel)]="newAdminName" name="newAdminName" placeholder="Admin Name" required class="form-control text-xs">
                  <input type="email" [(ngModel)]="newAdminEmail" name="newAdminEmail" placeholder="Corporate Email" required class="form-control text-xs">
                  <input type="password" [(ngModel)]="newAdminPassword" name="newAdminPassword" placeholder="Initial Password" required class="form-control text-xs">
                  <button type="submit" class="btn btn-primary text-xs py-2">+ Add Admin</button>
                </form>
              </div>
            }
          </div>
        }

      </div>

      <!-- Generate Certificate Modal (Full-Viewport Centered) -->
      @if (showGenerateModal()) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
          <div class="my-auto max-w-2xl w-full bg-white rounded-2xl shadow-2xl p-6 sm:p-8 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div class="flex items-center gap-3">
                <img src="/raven_logo.jpeg" alt="Raventiq Logo" class="w-10 h-10 rounded-full object-cover border border-amber-500/50 bg-[#0a1b2d]">
                <div>
                  <h2 class="text-xl font-black text-slate-900 brand-font">Generate College Internship Certificate</h2>
                  <p class="text-xs text-slate-500 mt-0.5">Raventiq Technologies Official Credential Engine</p>
                </div>
              </div>
              <button (click)="closeGenerateModal()" class="text-slate-400 hover:text-slate-600">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            @if (generateError()) {
              <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs mb-4">
                {{ generateError() }}
              </div>
            }

            <form (ngSubmit)="submitGenerateCertificate()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="form-label text-xs">Student Full Name *</label>
                  <input type="text" [(ngModel)]="genStudentName" name="genStudentName" required placeholder="Enter student full name" class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">Student Email</label>
                  <input type="email" [(ngModel)]="genStudentEmail" name="genStudentEmail" placeholder="Enter student email" class="form-control text-xs">
                </div>
              </div>

              <div>
                <label class="form-label text-xs">Program / Domain Name *</label>
                <input type="text" [(ngModel)]="genProgramName" name="genProgramName" required placeholder="Enter internship domain or program title" class="form-control text-xs">
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="form-label text-xs">Internship Duration / Certificate Type *</label>
                  <select [(ngModel)]="genCertType" name="genCertType" required class="form-control text-xs">
                    <option value="" disabled>Select Internship Duration</option>
                    @for (duration of internshipDurations; track duration.value) {
                      <option [value]="duration.value">{{ duration.label }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="form-label text-xs">Taught By (Class Instructor) *</label>
                  <select [(ngModel)]="genInstructorSelect" name="genInstructorSelect" required class="form-control text-xs">
                    <option value="" disabled>Select Instructor</option>
                    @for (inst of instructors(); track inst.id) {
                      <option [value]="inst.name">{{ inst.name }}</option>
                    }
                    <option value="__other__">Other (Enter Instructor Name)</option>
                  </select>
                </div>
              </div>

              @if (genInstructorSelect === '__other__') {
                <div>
                  <label class="form-label text-xs">Enter Instructor Name *</label>
                  <input type="text" [(ngModel)]="genCustomInstructorName" name="genCustomInstructorName" required placeholder="Enter name of the instructor who taught this class" class="form-control text-xs">
                </div>
              }

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="form-label text-xs">Issue Date *</label>
                  <input type="date" [(ngModel)]="genIssueDate" name="genIssueDate" required class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">Completion Date *</label>
                  <input type="date" [(ngModel)]="genCompletionDate" name="genCompletionDate" required class="form-control text-xs">
                </div>
              </div>

              <div>
                <label class="form-label text-xs">Internal Notes / College Name (Optional)</label>
                <textarea [(ngModel)]="genNotes" name="genNotes" rows="2" placeholder="Enter college name or remarks (optional)" class="form-control text-xs"></textarea>
              </div>

              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                <span>Signatures embedded automatically:</span>
                <span class="font-bold text-slate-800">{{ signatorySummary() }}</span>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button type="button" (click)="closeGenerateModal()" class="btn btn-secondary text-xs">Cancel</button>
                <button type="submit"
                        [disabled]="submittingGen() || !genStudentName || !genProgramName || !genCertType || !resolvedInstructorName || !genIssueDate || !genCompletionDate"
                        class="btn btn-gold text-xs font-bold py-2.5 px-6">
                  {{ submittingGen() ? 'Generating & Signing...' : 'Generate & Issue Certificate' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  private certService = inject(CertificateService);
  private letterService = inject(LetterService);

  readonly internshipDurations = [
    { value: '1 Week Internship', label: '1 Week Internship (Online)' },
    { value: '2 Weeks Internship', label: '2 Weeks Internship (Online)' },
    { value: '1 Month Internship', label: '1 Month Internship (Online)' },
    { value: '6 Months Internship', label: '6 Months Internship (Online)' }
  ];

  sidebarOpen = signal(true);
  stats = signal<DashboardStats | null>(null);
  letterStats = signal<LetterStats | null>(null);
  certificates = signal<Certificate[]>([]);
  resetRequests = signal<ResetRequest[]>([]);
  team = signal<User[]>([]);
  instructors = signal<Instructor[]>([]);
  allInstructorNames = signal<string[]>([]);
  durations = signal<ProgramDuration[]>([]);

  activeSection = signal<SidebarSection>('certificates');
  searchTerm = '';
  filterType = '';
  filterInstructor = '';
  filterStatus = '';

  // Generate Certificate Modal State
  showGenerateModal = signal(false);
  genStudentName = '';
  genStudentEmail = '';
  genProgramName = '';
  genCertType = '';
  genInstructorSelect = '';
  genCustomInstructorName = '';
  genIssueDate = '';
  genCompletionDate = '';
  genNotes = '';
  submittingGen = signal(false);
  generateError = signal('');

  // Settings forms
  newDurationLabel = '';
  newAdminName = '';
  newAdminEmail = '';
  newAdminPassword = '';

  pendingRequestsCount = computed(() =>
    this.resetRequests().filter(r => r.status === 'pending').length
  );

  activeLetterType = computed(() => {
    const sec = this.activeSection();
    if (sec === 'offer_stipend' || sec === 'experience') return sec;
    return 'offer_training';
  });

  signatorySummary = computed(() => {
    const signatories = this.team().slice(0, 2);
    if (!signatories.length) {
      return 'Executive Co-Founders';
    }
    return signatories.map(m => `${m.name} (${m.signature_title || m.role})`).join(' & ');
  });

  get resolvedInstructorName(): string {
    if (this.genInstructorSelect === '__other__') {
      return this.genCustomInstructorName.trim();
    }
    return this.genInstructorSelect.trim();
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(open => !open);
  }

  ngOnInit(): void {
    this.loadStats();
    this.loadLetterStats();
    this.loadCertificates();
    this.loadResetRequests();
    this.loadTeam();
    this.loadInstructors();
    this.loadDurations();
  }

  loadStats(): void {
    this.certService.getStats().subscribe({
      next: (res) => this.stats.set(res),
      error: (err) => console.error('Failed to load stats', err)
    });
  }

  loadLetterStats(): void {
    this.letterService.getStats().subscribe({
      next: (res) => this.letterStats.set(res),
      error: (err) => console.error('Failed to load letter stats', err)
    });
  }

  loadDurations(): void {
    this.letterService.getDurations().subscribe({
      next: (res) => this.durations.set(res.durations),
      error: (err) => console.error('Failed to load durations', err)
    });
  }

  loadCertificates(): void {
    this.certService.getCertificates({
      search: this.searchTerm,
      type: this.filterType,
      instructor: this.filterInstructor,
      status: this.filterStatus
    }).subscribe({
      next: (res) => this.certificates.set(res.certificates),
      error: (err) => console.error('Failed to load certificates', err)
    });
  }

  loadInstructors(): void {
    this.certService.getInstructors().subscribe({
      next: (res) => {
        this.instructors.set(res.instructors);
        this.allInstructorNames.set(res.allInstructorNames || res.instructors.map(i => i.name));
      },
      error: (err) => console.error('Failed to load instructors', err)
    });
  }

  loadResetRequests(): void {
    this.certService.getResetRequests().subscribe({
      next: (res) => this.resetRequests.set(res.requests),
      error: (err) => console.error('Failed to load requests', err)
    });
  }

  loadTeam(): void {
    this.auth.getTeam().subscribe({
      next: (res) => this.team.set(res.team),
      error: (err) => console.error('Failed to load team', err)
    });
  }

  onFilterChange(): void {
    this.loadCertificates();
  }

  openGenerateModal(): void {
    this.generateError.set('');
    this.showGenerateModal.set(true);
  }

  closeGenerateModal(): void {
    this.showGenerateModal.set(false);
    this.generateError.set('');
  }

  private resetGenerateForm(): void {
    this.genStudentName = '';
    this.genStudentEmail = '';
    this.genProgramName = '';
    this.genCertType = '';
    this.genInstructorSelect = '';
    this.genCustomInstructorName = '';
    this.genIssueDate = '';
    this.genCompletionDate = '';
    this.genNotes = '';
  }

  submitGenerateCertificate(): void {
    const instructorName = this.resolvedInstructorName;
    if (!this.genStudentName.trim() || !this.genProgramName.trim() || !this.genCertType || !instructorName || !this.genIssueDate || !this.genCompletionDate) {
      return;
    }

    this.submittingGen.set(true);
    this.generateError.set('');

    this.certService.generateCertificate({
      student_name: this.genStudentName.trim(),
      student_email: this.genStudentEmail.trim(),
      program_name: this.genProgramName.trim(),
      certificate_type: this.genCertType,
      instructor_name: instructorName,
      issue_date: this.genIssueDate,
      completion_date: this.genCompletionDate,
      notes: this.genNotes.trim()
    }).subscribe({
      next: (res) => {
        this.submittingGen.set(false);
        this.showGenerateModal.set(false);
        this.resetGenerateForm();
        this.loadStats();
        this.loadCertificates();
        this.loadInstructors();

        if (res.certificate) {
          this.downloadPdfAsAdmin(res.certificate);
        }
      },
      error: (err) => {
        this.submittingGen.set(false);
        this.generateError.set(err.error?.error || 'Failed to generate certificate.');
      }
    });
  }

  resetDownloadCount(cert: Certificate): void {
    if (confirm(`Reset download limit for ${cert.student_name}? This will reset the count to 0 and allow them 2 new downloads.`)) {
      this.certService.resetDownloadCount(cert.id, true).subscribe({
        next: (res) => {
          alert(res.message);
          this.loadStats();
          this.loadCertificates();
          this.loadResetRequests();
        },
        error: (err) => alert(err.error?.message || 'Failed to reset download count')
      });
    }
  }

  downloadPdfAsAdmin(cert: Certificate): void {
    this.certService.downloadAdminPdf(cert.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Raventiq-Certificate-${cert.certificate_number}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('Failed to download PDF')
    });
  }

  toggleCertStatus(cert: Certificate): void {
    const newStatus = cert.status === 'valid' ? 'revoked' : 'valid';
    this.certService.updateCertificate(cert.id, { status: newStatus }).subscribe({
      next: () => {
        this.certificates.update(list =>
          list.map(item => (item.id === cert.id ? { ...item, status: newStatus } : item))
        );
        this.loadStats();
      },
      error: () => alert('Failed to update status')
    });
  }

  deleteCert(cert: Certificate): void {
    if (confirm(`Permanently delete certificate ${cert.certificate_number} for ${cert.student_name}? This cannot be undone.`)) {
      this.certService.deleteCertificate(cert.id).subscribe({
        next: () => {
          this.loadStats();
          this.loadCertificates();
        },
        error: () => alert('Failed to delete certificate')
      });
    }
  }

  approveReset(req: ResetRequest): void {
    this.certService.approveResetRequest(req.id).subscribe({
      next: (res) => {
        alert(res.message);
        this.loadStats();
        this.loadCertificates();
        this.loadResetRequests();
      },
      error: () => alert('Failed to approve request')
    });
  }

  rejectReset(req: ResetRequest): void {
    this.certService.rejectResetRequest(req.id).subscribe({
      next: () => {
        this.loadResetRequests();
      },
      error: () => alert('Failed to reject request')
    });
  }

  onAddDuration(): void {
    if (!this.newDurationLabel.trim()) return;
    this.letterService.addDuration(this.newDurationLabel.trim()).subscribe({
      next: () => {
        this.newDurationLabel = '';
        this.loadDurations();
      },
      error: (err) => alert(err.error?.error || 'Failed to add duration')
    });
  }

  removeDuration(dur: ProgramDuration): void {
    if (confirm(`Remove duration "${dur.label}" from dropdowns?`)) {
      this.letterService.deleteDuration(dur.id).subscribe({
        next: () => this.loadDurations(),
        error: () => alert('Failed to remove duration')
      });
    }
  }

  onCreateAdmin(): void {
    if (!this.newAdminName || !this.newAdminEmail || !this.newAdminPassword) return;
    this.auth.createAdmin({
      name: this.newAdminName,
      email: this.newAdminEmail,
      password: this.newAdminPassword
    }).subscribe({
      next: () => {
        alert('Admin created successfully');
        this.newAdminName = '';
        this.newAdminEmail = '';
        this.newAdminPassword = '';
        this.loadTeam();
      },
      error: (err) => alert(err.error?.error || 'Failed to create admin')
    });
  }
}
