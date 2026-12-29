import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { VerificationService } from '../../services/verification.service';
import { LetterType, VerificationResult } from '../../models/certificate.model';

@Component({
  selector: 'app-verify',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div class="max-w-4xl mx-auto space-y-8">

        <!-- Header Hero -->
        <div class="text-center space-y-2">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold uppercase tracking-wider">
            <span class="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
            Official Cryptographic Credential Registry
          </div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight brand-font">
            Credential & Letter Verification Portal
          </h1>
          <p class="text-slate-600 max-w-xl mx-auto text-sm sm:text-base">
            Verify the authenticity of Internship Certificates, Offer Letters, and Experience Letters issued by <strong class="text-slate-900">Raventiq Technologies</strong>.
          </p>
        </div>

        <!-- Search / Token Input Bar -->
        <div class="glass-card p-4 sm:p-6 rounded-2xl shadow-lg border border-slate-200">
          <form (ngSubmit)="onSearch()" class="flex flex-col sm:flex-row gap-3">
            <div class="relative flex-grow">
              <input type="text" 
                     [(ngModel)]="searchIdentifier" 
                     name="searchIdentifier"
                     placeholder="Enter Certificate / Letter Reference Number or Verification Token..." 
                     required
                     class="form-control pl-10 py-3 text-base">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </span>
            </div>
            <button type="submit" 
                    [disabled]="loading() || !searchIdentifier" 
                    class="btn btn-primary py-3 px-6 whitespace-nowrap text-sm font-semibold">
              @if (loading()) {
                <svg class="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Verifying...
              } @else {
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                Verify Now
              }
            </button>
          </form>
        </div>

        <!-- Error Message -->
        @if (errorMessage()) {
          <div class="p-5 rounded-xl bg-red-50 border border-red-200 text-red-800 animate-fade-in flex items-start gap-3 shadow-sm">
            <svg class="w-6 h-6 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            <div>
              <h4 class="font-bold text-sm">Verification Failed</h4>
              <p class="text-xs mt-1 text-red-700">{{ errorMessage() }}</p>
            </div>
          </div>
        }

        <!-- CASE 1: CERTIFICATE VERIFICATION CARD -->
        @if (result(); as res) {
          @if (res.certificate; as cert) {
            <div class="glass-card rounded-2xl shadow-xl overflow-hidden border border-slate-200 animate-fade-in">
              
              <!-- Authenticity Header Banner -->
              <div class="text-white p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3"
                   [ngClass]="res.verified ? 'bg-gradient-to-r from-emerald-600 to-teal-700' : 'bg-gradient-to-r from-red-600 to-rose-700'">
                <div class="flex items-center gap-3">
                  <img src="/raven_logo.jpeg"
                       alt="Raventiq Logo"
                       class="w-11 h-11 rounded-full object-cover border-2 border-white/60 shadow bg-[#0a1b2d]">
                  <div>
                    <div class="text-lg font-extrabold uppercase tracking-wide flex items-center gap-2">
                      <span>{{ res.verified ? 'Valid Official Credential' : 'Credential ' + cert.status }}</span>
                      <span class="text-xs bg-white font-bold px-2 py-0.5 rounded uppercase"
                            [ngClass]="res.verified ? 'text-emerald-800' : 'text-red-800'">
                        {{ res.verified ? 'AUTHENTIC' : cert.status }}
                      </span>
                    </div>
                    <div class="text-xs text-white/90">Digitally signed & issued by {{ res.issuer.organization }}</div>
                  </div>
                </div>

                <div class="text-xs text-right bg-black/20 px-3 py-1.5 rounded-lg border border-white/10 font-mono">
                  Cert No: <strong class="text-white">{{ cert.certificate_number }}</strong>
                </div>
              </div>

              <!-- Certificate Visual Representation -->
              <div class="p-6 sm:p-8 space-y-6">
                <div class="text-center py-4 border-b border-slate-200">
                  <div class="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-1">Presented To</div>
                  <div class="text-2xl sm:text-3xl font-extrabold text-slate-900 cert-title-font text-indigo-950">
                    {{ cert.student_name }}
                  </div>
                  <div class="mt-3 inline-block px-4 py-1.5 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold uppercase tracking-wider">
                    {{ cert.certificate_type }}
                  </div>
                  <div class="mt-2 text-base sm:text-lg font-semibold text-slate-700">
                    {{ cert.program_name }}
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">Completion Date</span>
                    <span class="font-bold text-slate-800 text-sm">{{ cert.completion_date | date:'longDate' }}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">Issue Date</span>
                    <span class="font-bold text-slate-800 text-sm">{{ cert.issue_date | date:'longDate' }}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">Instructor</span>
                    <span class="font-bold text-slate-800 text-sm">{{ cert.instructor_name || 'Executive Faculty' }}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">Verification Token</span>
                    <span class="font-mono text-slate-700 text-[11px] truncate block" [title]="cert.verification_token">
                      {{ cert.verification_token.substring(0, 20) }}...
                    </span>
                  </div>
                </div>

                <!-- Dynamic Executive Signatories Display -->
                <div class="border-t border-b border-slate-200 py-6">
                  <div class="text-xs uppercase font-bold text-slate-400 tracking-wider text-center mb-4">
                    Authorized Executive Signatories
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 text-center">
                    @for (sig of res.signatories; track sig.name) {
                      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 relative">
                        @if (sig.signature_image) {
                          <img [src]="'/' + sig.signature_image" [alt]="sig.name + ' Signature'" class="h-12 mx-auto object-contain mb-1">
                        } @else {
                          <div class="text-2xl text-blue-900 signature-font mb-1">{{ sig.name }}</div>
                        }
                        <div class="w-36 h-0.5 bg-slate-400 mx-auto mb-2"></div>
                        <div class="text-sm font-bold text-slate-900">{{ sig.name }}</div>
                        <div class="text-xs font-semibold text-amber-700">{{ sig.role }}</div>
                        <div class="text-[11px] text-slate-500">{{ sig.organization }}</div>
                        <span class="inline-flex items-center gap-1 mt-2 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
                          {{ sig.status }}
                        </span>
                      </div>
                    }
                  </div>
                </div>

                <!-- Download Action Section with 2-Download Restriction -->
                @if (res.download_status; as dl) {
                  <div class="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 text-white shadow-lg space-y-4">
                    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <h3 class="text-base font-bold text-white flex items-center gap-2">
                          <svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                          </svg>
                          Official High-Resolution PDF Download
                        </h3>
                        <p class="text-xs text-slate-300 mt-1">
                          Download Policy: Maximum {{ dl.max_allowed }} downloads allowed per student credential.
                        </p>
                      </div>

                      <div class="px-3 py-1.5 rounded-lg border text-xs font-bold"
                           [ngClass]="dl.is_limit_reached ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'">
                        Downloads Used: {{ dl.current_count }} / {{ dl.max_allowed }}
                      </div>
                    </div>

                    @if (!dl.is_limit_reached && res.verified) {
                      <div class="flex flex-col sm:flex-row items-center gap-3 pt-2">
                        <button type="button"
                                (click)="onDownloadPdf()"
                                [disabled]="downloading()"
                                class="btn btn-gold w-full sm:w-auto py-3 px-8 text-sm font-bold flex items-center justify-center gap-2 shadow-xl">
                          @if (downloading()) {
                            <svg class="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                            </svg>
                            <span>Generating Official PDF...</span>
                          } @else {
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                            </svg>
                            <span>Download Official Certificate PDF</span>
                            <span class="text-xs opacity-90">({{ dl.remaining_downloads }} left)</span>
                          }
                        </button>

                        <div class="text-[11px] text-slate-400">
                          Includes authorized executive signatures and verifiable QR code.
                        </div>
                      </div>
                    }

                    @if (dl.is_limit_reached) {
                      <div class="p-4 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 space-y-3">
                        <div class="flex items-start gap-3">
                          <div class="p-2 rounded-lg bg-red-500/20 text-red-400 shrink-0">
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                            </svg>
                          </div>
                          <div>
                            <h4 class="font-extrabold text-white text-sm">Download Limit Reached (Maximum {{ dl.max_allowed }} Downloads Allowed)</h4>
                            <p class="text-xs text-red-300 mt-1 leading-relaxed">
                              You have reached the download limit for this certificate. To prevent unauthorized re-distribution, downloads are locked.
                              Please contact <strong class="text-white">SuperAdmin or Admin</strong> at {{ res.issuer.organization }} to request download access reset.
                            </p>
                          </div>
                        </div>

                        <div class="pt-2 flex flex-col sm:flex-row gap-3 items-center">
                          <button type="button"
                                  (click)="showResetModal.set(true)"
                                  class="btn btn-danger text-xs py-2 px-5 w-full sm:w-auto font-bold shadow-md flex items-center justify-center gap-1.5">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                            </svg>
                            <span>Request Download Access Reset</span>
                          </button>

                          @if (res.contacts?.length) {
                            <div class="text-xs text-slate-400 flex flex-wrap gap-2">
                              <span>Direct Contacts:</span>
                              @for (c of res.contacts; track c.email; let last = $last) {
                                <a [href]="'mailto:' + c.email" class="text-blue-400 underline">{{ c.email }}</a>
                                @if (!last) { <span>•</span> }
                              }
                            </div>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- CASE 2: OFFER LETTER / STIPEND OFFER LETTER / EXPERIENCE LETTER (VIEW-ONLY VERIFICATION) -->
          @if (res.letter; as ltr) {
            <div class="glass-card rounded-2xl shadow-xl overflow-hidden border border-slate-200 animate-fade-in">
              <!-- Authenticity Header Banner -->
              <div class="text-white p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3"
                   [ngClass]="res.verified ? 'bg-gradient-to-r from-emerald-600 to-teal-700' : 'bg-gradient-to-r from-red-600 to-rose-700'">
                <div class="flex items-center gap-3">
                  <img src="/raven_logo.jpeg"
                       alt="Raventiq Logo"
                       class="w-11 h-11 rounded-full object-cover border-2 border-white/60 shadow bg-[#0a1b2d]">
                  <div>
                    <div class="text-lg font-extrabold uppercase tracking-wide flex items-center gap-2">
                      <span>{{ res.verified ? 'Verified Official Letter' : 'Document ' + ltr.status }}</span>
                      <span class="text-xs bg-white font-bold px-2 py-0.5 rounded uppercase"
                            [ngClass]="res.verified ? 'text-emerald-800' : 'text-red-800'">
                        {{ res.verified ? 'AUTHENTIC' : ltr.status }}
                      </span>
                    </div>
                    <div class="text-xs text-white/90">{{ getLetterTypeLabel(ltr.letter_type) }} • {{ res.issuer.organization }}</div>
                  </div>
                </div>

                <div class="text-xs text-right bg-black/20 px-3 py-1.5 rounded-lg border border-white/10 font-mono">
                  Ref No: <strong class="text-white">{{ ltr.letter_number }}</strong>
                </div>
              </div>

              <div class="p-6 sm:p-8 space-y-6">
                <div class="text-center py-4 border-b border-slate-200">
                  <div class="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-1">Issued To</div>
                  <div class="text-2xl sm:text-3xl font-extrabold text-slate-900 cert-title-font text-indigo-950">
                    {{ ltr.student_name }}
                  </div>
                  @if (ltr.college_name) {
                    <div class="text-xs text-slate-500 mt-1">{{ ltr.college_name }}</div>
                  }
                  <div class="mt-3 inline-block px-4 py-1.5 rounded-full bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold uppercase tracking-wider">
                    {{ getLetterTypeLabel(ltr.letter_type) }} • {{ ltr.duration_label }}
                  </div>
                  <div class="mt-2 text-base sm:text-lg font-semibold text-slate-700">
                    {{ ltr.program_name }}
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">Start Date</span>
                    <span class="font-bold text-slate-800 text-sm">{{ ltr.start_date | date:'longDate' }}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">{{ ltr.end_date ? 'End Date' : 'Issue Date' }}</span>
                    <span class="font-bold text-slate-800 text-sm">{{ (ltr.end_date || ltr.issue_date) | date:'longDate' }}</span>
                  </div>
                  <div>
                    <span class="text-slate-500 block uppercase font-medium">Mentor / Instructor</span>
                    <span class="font-bold text-slate-800 text-sm">{{ ltr.instructor_name || 'Executive Faculty' }}</span>
                  </div>
                  @if (ltr.letter_type === 'offer_stipend' && ltr.stipend_amount) {
                    <div>
                      <span class="text-amber-700 block uppercase font-medium">Stipend</span>
                      <span class="font-bold text-amber-800 text-sm">{{ ltr.stipend_amount }} ({{ ltr.stipend_cycle || 'Monthly' }})</span>
                    </div>
                  } @else {
                    <div>
                      <span class="text-slate-500 block uppercase font-medium">Issue Date</span>
                      <span class="font-bold text-slate-800 text-sm">{{ ltr.issue_date | date:'longDate' }}</span>
                    </div>
                  }
                </div>

                <!-- Dynamic Executive Signatories Display -->
                <div class="border-t border-b border-slate-200 py-6">
                  <div class="text-xs uppercase font-bold text-slate-400 tracking-wider text-center mb-4">
                    Authorized Executive Signatories
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 text-center">
                    @for (sig of res.signatories; track sig.name) {
                      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 relative">
                        @if (sig.signature_image) {
                          <img [src]="'/' + sig.signature_image" [alt]="sig.name + ' Signature'" class="h-12 mx-auto object-contain mb-1">
                        } @else {
                          <div class="text-2xl text-blue-900 signature-font mb-1">{{ sig.name }}</div>
                        }
                        <div class="w-36 h-0.5 bg-slate-400 mx-auto mb-2"></div>
                        <div class="text-sm font-bold text-slate-900">{{ sig.name }}</div>
                        <div class="text-xs font-semibold text-amber-700">{{ sig.role }}</div>
                        <div class="text-[11px] text-slate-500">{{ sig.organization }}</div>
                        <span class="inline-flex items-center gap-1 mt-2 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
                          {{ sig.status }}
                        </span>
                      </div>
                    }
                  </div>
                </div>

                <!-- View-Only Verification Notice -->
                <div class="p-4 rounded-xl bg-slate-900 text-slate-200 text-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5">
                    <svg class="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                    </svg>
                    <span>
                      <strong>View-Only Authenticity Check:</strong> Official Offer & Experience Letters are issued directly by Raventiq Technologies leadership and verified here for HR & college confirmation.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          }
        }

      </div>

      <!-- Request Reset Modal (for Certificates) -->
      @if (showResetModal() && result(); as res) {
        @if (res.certificate; as cert) {
          <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
            <div class="max-w-md w-full bg-white rounded-2xl shadow-2xl p-6 border border-slate-200">
              <div class="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
                <h3 class="text-base font-bold text-slate-900">Request Download Limit Reset</h3>
                <button (click)="showResetModal.set(false)" class="text-slate-400 hover:text-slate-600">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>

              @if (resetSuccessMessage()) {
                <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs mb-4">
                  {{ resetSuccessMessage() }}
                </div>
              }

              <form (ngSubmit)="submitResetRequest()" class="space-y-4">
                <div>
                  <label class="form-label text-xs">Certificate Number</label>
                  <input type="text" [value]="cert.certificate_number" disabled class="form-control bg-slate-100 text-xs font-mono">
                </div>

                <div>
                  <label class="form-label text-xs">Student Full Name</label>
                  <input type="text" [(ngModel)]="resetName" name="resetName" required class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">Student Email (optional)</label>
                  <input type="email" [(ngModel)]="resetEmail" name="resetEmail" class="form-control text-xs" placeholder="Enter your email address">
                </div>

                <div>
                  <label class="form-label text-xs">Reason for Reset Request</label>
                  <textarea [(ngModel)]="resetReason" name="resetReason" rows="3" required placeholder="Explain why you need additional downloads..." class="form-control text-xs"></textarea>
                </div>

                <div class="flex justify-end gap-2 pt-2">
                  <button type="button" (click)="showResetModal.set(false)" class="btn btn-secondary text-xs">Cancel</button>
                  <button type="submit" [disabled]="submittingReset() || !resetReason" class="btn btn-primary text-xs">
                    {{ submittingReset() ? 'Submitting...' : 'Submit Reset Request' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        }
      }
    </div>
  `
})
export class VerifyComponent implements OnInit {
  searchIdentifier = '';
  loading = signal(false);
  downloading = signal(false);
  errorMessage = signal('');
  result = signal<VerificationResult | null>(null);

  // Reset Request Modal
  showResetModal = signal(false);
  resetName = '';
  resetEmail = '';
  resetReason = '';
  submittingReset = signal(false);
  resetSuccessMessage = signal('');

  private route = inject(ActivatedRoute);
  private verifyService = inject(VerificationService);

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const token = params['token'];
      if (token) {
        this.searchIdentifier = token;
        this.verifyIdentifier(token);
      }
    });

    this.route.queryParams.subscribe(q => {
      if (q['token']) {
        this.searchIdentifier = q['token'];
        this.verifyIdentifier(q['token']);
      } else if (q['cert']) {
        this.searchIdentifier = q['cert'];
        this.verifyIdentifier(q['cert']);
      }
    });
  }

  getLetterTypeLabel(type: LetterType): string {
    switch (type) {
      case 'offer_training': return 'Internship Offer Letter';
      case 'offer_stipend': return 'Stipend Internship Offer Letter';
      case 'experience': return 'Internship Experience Letter';
    }
  }

  onSearch(): void {
    if (!this.searchIdentifier.trim()) return;
    this.verifyIdentifier(this.searchIdentifier.trim());
  }

  verifyIdentifier(id: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.result.set(null);

    this.verifyService.verifyCertificate(id).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.result.set(res);
        if (res.certificate) {
          this.resetName = res.certificate.student_name;
          this.resetEmail = res.certificate.student_email || '';
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message || 'Document not found or invalid identifier. Please check and try again.');
      }
    });
  }

  onDownloadPdf(): void {
    const current = this.result();
    if (!current || !current.certificate || !current.download_status) return;
    const cert = current.certificate;
    const dl = current.download_status;
    this.downloading.set(true);

    this.verifyService.downloadCertificate(cert.verification_token).subscribe({
      next: (response) => {
        this.downloading.set(false);
        const blob = response.body;
        if (!blob) return;

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Raventiq-Certificate-${cert.certificate_number}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        const nextCount = dl.current_count + 1;
        this.result.set({
          ...current,
          download_status: {
            ...dl,
            current_count: nextCount,
            remaining_downloads: Math.max(0, dl.max_allowed - nextCount),
            is_limit_reached: nextCount >= dl.max_allowed
          }
        });
      },
      error: (err) => {
        this.downloading.set(false);
        const latest = this.result();
        if (latest && latest.download_status) {
          this.result.set({
            ...latest,
            download_status: {
              ...latest.download_status,
              is_limit_reached: true
            }
          });
        }
        alert(err.error?.message || 'Download limit reached. Please contact SuperAdmin or Admin.');
      }
    });
  }

  submitResetRequest(): void {
    const current = this.result();
    if (!current || !current.certificate || !this.resetReason.trim()) return;
    this.submittingReset.set(true);
    this.resetSuccessMessage.set('');

    this.verifyService.requestDownloadReset({
      certificate_number: current.certificate.certificate_number,
      student_name: this.resetName,
      student_email: this.resetEmail,
      reason: this.resetReason
    }).subscribe({
      next: (res) => {
        this.submittingReset.set(false);
        this.resetSuccessMessage.set(res.message);
        setTimeout(() => {
          this.showResetModal.set(false);
          this.resetReason = '';
          this.resetSuccessMessage.set('');
        }, 3000);
      },
      error: (err) => {
        this.submittingReset.set(false);
        alert(err.error?.message || 'Failed to submit reset request.');
      }
    });
  }
}
