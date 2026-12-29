import { Component, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LetterService } from '../../services/letter.service';
import { Instructor, Letter, LetterType, ProgramDuration } from '../../models/certificate.model';

@Component({
  selector: 'app-letter-section',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="space-y-4 animate-fade-in">

      <!-- Section Header -->
      <div class="glass-card p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-lg font-black text-slate-900 brand-font">{{ sectionTitle }}</h2>
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                  [ngClass]="badgeClass">
              {{ sectionBadge }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-1">{{ sectionSubtitle }}</p>
        </div>

        <button (click)="openModal()" class="btn btn-gold py-2.5 px-5 text-xs font-bold shadow-md flex items-center gap-1.5 whitespace-nowrap">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          <span>{{ createButtonLabel }}</span>
        </button>
      </div>

      <!-- Search & Filter Bar -->
      <div class="glass-card p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div class="w-full md:w-80 relative">
          <input type="text"
                 [(ngModel)]="searchTerm"
                 (ngModelChange)="loadLetters()"
                 placeholder="Search student, ref no, college, domain..."
                 class="form-control text-xs pl-9 py-2">
          <span class="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select [(ngModel)]="filterDuration" (change)="loadLetters()" class="form-control text-xs py-2 w-auto">
            <option value="">All Durations</option>
            @for (dur of durations(); track dur.id) {
              <option [value]="dur.label">{{ dur.label }}</option>
            }
          </select>

          <select [(ngModel)]="filterInstructor" (change)="loadLetters()" class="form-control text-xs py-2 w-auto">
            <option value="">All Instructors</option>
            @for (name of allInstructorNames(); track name) {
              <option [value]="name">{{ name }}</option>
            }
          </select>

          <select [(ngModel)]="filterStatus" (change)="loadLetters()" class="form-control text-xs py-2 w-auto">
            <option value="">All Statuses</option>
            <option value="valid">Valid</option>
            <option value="revoked">Revoked</option>
          </select>

          <button (click)="loadLetters()" class="btn btn-secondary text-xs py-2 px-3" title="Refresh List">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          </button>
        </div>
      </div>

      <!-- Letters Table -->
      <div class="glass-card rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-700 uppercase tracking-wider font-bold border-b border-slate-200">
                <th class="p-3.5">Ref Number</th>
                <th class="p-3.5">Student Details</th>
                <th class="p-3.5">Program & Duration</th>
                @if (letterType() === 'offer_stipend') {
                  <th class="p-3.5">Stipend</th>
                }
                <th class="p-3.5">Taught By</th>
                <th class="p-3.5">Dates</th>
                <th class="p-3.5">Status</th>
                <th class="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              @for (item of letters(); track item.id) {
                <tr class="hover:bg-slate-50 transition-colors">
                  <td class="p-3.5 font-mono font-bold text-blue-900 whitespace-nowrap">
                    <a [routerLink]="['/verify', item.verification_token]" target="_blank" class="hover:underline flex items-center gap-1">
                      <span>{{ item.letter_number }}</span>
                      <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                    </a>
                  </td>

                  <td class="p-3.5">
                    <div class="font-bold text-slate-900 text-sm">{{ item.student_name }}</div>
                    @if (item.college_name) {
                      <div class="text-[11px] text-slate-600">{{ item.college_name }}</div>
                    }
                    @if (item.student_email) {
                      <div class="text-[11px] text-slate-400">{{ item.student_email }}</div>
                    }
                  </td>

                  <td class="p-3.5">
                    <div class="font-medium text-slate-800 line-clamp-1" [title]="item.program_name">{{ item.program_name }}</div>
                    <span class="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                      {{ item.duration_label }}
                    </span>
                  </td>

                  @if (letterType() === 'offer_stipend') {
                    <td class="p-3.5">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {{ item.stipend_amount }} ({{ item.stipend_cycle || 'Monthly' }})
                      </span>
                    </td>
                  }

                  <td class="p-3.5">
                    @if (item.instructor_name) {
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">
                        {{ item.instructor_name }}
                      </span>
                    } @else {
                      <span class="text-slate-400">—</span>
                    }
                  </td>

                  <td class="p-3.5 text-slate-600 whitespace-nowrap">
                    <div>Start: {{ item.start_date | date:'mediumDate' }}</div>
                    @if (item.end_date) {
                      <div class="text-[11px] text-slate-400">End: {{ item.end_date | date:'mediumDate' }}</div>
                    }
                  </td>

                  <td class="p-3.5">
                    <span class="badge" [ngClass]="item.status === 'valid' ? 'badge-valid' : 'badge-revoked'">
                      {{ item.status }}
                    </span>
                  </td>

                  <td class="p-3.5 text-right whitespace-nowrap">
                    <div class="flex items-center justify-end gap-1.5">
                      <button (click)="downloadPdf(item)"
                              title="Download Official PDF"
                              class="p-1.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                      </button>

                      <button (click)="toggleStatus(item)"
                              [title]="item.status === 'valid' ? 'Revoke Letter' : 'Reactivate Letter'"
                              class="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors">
                        @if (item.status === 'valid') {
                          <svg class="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
                        } @else {
                          <svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                        }
                      </button>

                      @if (auth.isSuperAdmin()) {
                        <button (click)="deleteLetter(item)"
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
                  <td [attr.colspan]="letterType() === 'offer_stipend' ? 8 : 7" class="p-8 text-center text-slate-400">
                    No records found yet. Click "{{ createButtonLabel }}" to issue one.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Generate Letter Modal (Full-Viewport Centered) -->
      @if (showModal()) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
          <div class="my-auto max-w-2xl w-full bg-white rounded-2xl shadow-2xl p-6 sm:p-8 border border-slate-200 max-h-[90vh] overflow-y-auto">

            <div class="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div class="flex items-center gap-3">
                <img src="/raven_logo.jpeg" alt="Raventiq Logo" class="w-10 h-10 rounded-full object-cover border border-amber-500/50 bg-[#0a1b2d]">
                <div>
                  <h2 class="text-xl font-black text-slate-900 brand-font">{{ createButtonLabel }}</h2>
                  <p class="text-xs text-slate-500 mt-0.5">{{ sectionSubtitle }}</p>
                </div>
              </div>
              <button (click)="closeModal()" class="text-slate-400 hover:text-slate-600">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            @if (errorMsg()) {
              <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs mb-4">
                {{ errorMsg() }}
              </div>
            }

            <form (ngSubmit)="submitForm()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="form-label text-xs">Student Full Name *</label>
                  <input type="text" [(ngModel)]="studentName" name="studentName" required placeholder="Enter student full name" class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">Student Email</label>
                  <input type="email" [(ngModel)]="studentEmail" name="studentEmail" placeholder="Enter student email" class="form-control text-xs">
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="form-label text-xs">College / Institution Name</label>
                  <input type="text" [(ngModel)]="collegeName" name="collegeName" placeholder="Enter college name (optional)" class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">Program / Role Domain *</label>
                  <input type="text" [(ngModel)]="programName" name="programName" required placeholder="e.g. Full Stack Web Development" class="form-control text-xs">
                </div>
              </div>

              <!-- Dynamic Duration & Instructor Dropdowns -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="form-label text-xs">Training / Internship Duration *</label>
                  <select [(ngModel)]="durationLabel" name="durationLabel" required class="form-control text-xs">
                    <option value="" disabled>Select Duration</option>
                    @for (dur of durations(); track dur.id) {
                      <option [value]="dur.label">{{ dur.label }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="form-label text-xs">Taught By / Mentor *</label>
                  <select [(ngModel)]="instructorSelect" name="instructorSelect" required class="form-control text-xs">
                    <option value="" disabled>Select Instructor</option>
                    @for (inst of instructors(); track inst.id) {
                      <option [value]="inst.name">{{ inst.name }}</option>
                    }
                    <option value="__other__">Other (Enter Instructor Name)</option>
                  </select>
                </div>
              </div>

              @if (instructorSelect === '__other__') {
                <div>
                  <label class="form-label text-xs">Enter Instructor Name *</label>
                  <input type="text" [(ngModel)]="customInstructorName" name="customInstructorName" required placeholder="Enter mentor / instructor name" class="form-control text-xs">
                </div>
              }

              <!-- Stipend Fields (Strictly ONLY for 'offer_stipend') -->
              @if (letterType() === 'offer_stipend') {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                  <div>
                    <label class="form-label text-xs text-amber-900">Stipend Amount *</label>
                    <input type="text" [(ngModel)]="stipendAmount" name="stipendAmount" required placeholder="e.g. INR 5,000" class="form-control text-xs">
                  </div>
                  <div>
                    <label class="form-label text-xs text-amber-900">Stipend Pay Cycle *</label>
                    <select [(ngModel)]="stipendCycle" name="stipendCycle" required class="form-control text-xs">
                      <option value="Monthly">Monthly</option>
                      <option value="Weekly">Weekly</option>
                      <option value="One-time">One-time</option>
                      <option value="Upon Completion">Upon Completion</option>
                    </select>
                  </div>
                </div>
              }

              <!-- Dates Row -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="form-label text-xs">Issue Date *</label>
                  <input type="date" [(ngModel)]="issueDate" name="issueDate" required class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">Start / Joining Date *</label>
                  <input type="date" [(ngModel)]="startDate" name="startDate" required class="form-control text-xs">
                </div>

                <div>
                  <label class="form-label text-xs">
                    {{ letterType() === 'experience' ? 'End / Relieving Date *' : 'End Date (Optional)' }}
                  </label>
                  <input type="date" [(ngModel)]="endDate" name="endDate" [required]="letterType() === 'experience'" class="form-control text-xs">
                </div>
              </div>

              <!-- Performance Summary (for Experience Letter) -->
              @if (letterType() === 'experience') {
                <div>
                  <label class="form-label text-xs">Performance & Conduct Summary (Optional)</label>
                  <textarea [(ngModel)]="performanceSummary" name="performanceSummary" rows="3"
                            placeholder="Leave blank for standard corporate commendation, or enter custom project/performance remarks..."
                            class="form-control text-xs"></textarea>
                </div>
              }

              <!-- Signatories summary -->
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                <span>Official letterhead logo & signatures included:</span>
                <span class="font-bold text-slate-800">{{ signatorySummary() }}</span>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button type="button" (click)="closeModal()" class="btn btn-secondary text-xs">Cancel</button>
                <button type="submit" [disabled]="submitting() || !isFormValid" class="btn btn-gold text-xs font-bold py-2.5 px-6">
                  {{ submitting() ? 'Generating & Signing...' : 'Generate & Download PDF' }}
                </button>
              </div>
            </form>

          </div>
        </div>
      }

    </div>
  `
})
export class LetterSectionComponent {
  letterType = input.required<LetterType>();
  durations = input.required<ProgramDuration[]>();
  instructors = input.required<Instructor[]>();
  allInstructorNames = input.required<string[]>();
  signatorySummary = input.required<string>();
  lettersChanged = output<void>();

  auth = inject(AuthService);
  private letterService = inject(LetterService);

  letters = signal<Letter[]>([]);
  showModal = signal(false);
  submitting = signal(false);
  errorMsg = signal('');

  searchTerm = '';
  filterDuration = '';
  filterInstructor = '';
  filterStatus = '';

  // Modal fields
  studentName = '';
  studentEmail = '';
  collegeName = '';
  programName = '';
  durationLabel = '';
  instructorSelect = '';
  customInstructorName = '';
  stipendAmount = '';
  stipendCycle = 'Monthly';
  issueDate = '';
  startDate = '';
  endDate = '';
  performanceSummary = '';

  constructor() {
    effect(() => {
      // Reload whenever letterType changes
      this.letterType();
      this.searchTerm = '';
      this.filterDuration = '';
      this.filterInstructor = '';
      this.filterStatus = '';
      this.loadLetters();
    });
  }

  get sectionTitle(): string {
    switch (this.letterType()) {
      case 'offer_training': return 'Internship Offer Letters (Training)';
      case 'offer_stipend': return 'Stipend Offer Letters';
      case 'experience': return 'Internship Experience Letters';
    }
  }

  get sectionBadge(): string {
    switch (this.letterType()) {
      case 'offer_training': return 'No Stipend Mentioned';
      case 'offer_stipend': return 'Stipend Supported';
      case 'experience': return 'Post-Completion';
    }
  }

  get badgeClass(): string {
    switch (this.letterType()) {
      case 'offer_training': return 'bg-blue-100 text-blue-800 border border-blue-200';
      case 'offer_stipend': return 'bg-amber-100 text-amber-800 border border-amber-200';
      case 'experience': return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    }
  }

  get sectionSubtitle(): string {
    switch (this.letterType()) {
      case 'offer_training':
        return 'Welcome offer letter for paid online training internships (stipend is strictly excluded).';
      case 'offer_stipend':
        return 'Separate internship offer letter specifying agreed stipend amount and payment schedule.';
      case 'experience':
        return 'Official letterhead experience & relieving confirmation with tenure dates and signatures.';
    }
  }

  get createButtonLabel(): string {
    switch (this.letterType()) {
      case 'offer_training': return '+ Generate Offer Letter';
      case 'offer_stipend': return '+ Generate Stipend Offer Letter';
      case 'experience': return '+ Generate Experience Letter';
    }
  }

  get resolvedInstructorName(): string {
    if (this.instructorSelect === '__other__') {
      return this.customInstructorName.trim();
    }
    return this.instructorSelect.trim();
  }

  get isFormValid(): boolean {
    const baseValid =
      !!this.studentName.trim() &&
      !!this.programName.trim() &&
      !!this.durationLabel &&
      !!this.resolvedInstructorName &&
      !!this.issueDate &&
      !!this.startDate;

    if (!baseValid) return false;
    if (this.letterType() === 'offer_stipend' && !this.stipendAmount.trim()) return false;
    if (this.letterType() === 'experience' && !this.endDate) return false;
    return true;
  }

  loadLetters(): void {
    this.letterService.getLetters({
      letter_type: this.letterType(),
      search: this.searchTerm,
      duration: this.filterDuration,
      instructor: this.filterInstructor,
      status: this.filterStatus
    }).subscribe({
      next: (res) => this.letters.set(res.letters),
      error: (err) => console.error('Failed to load letters', err)
    });
  }

  openModal(): void {
    this.errorMsg.set('');
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.errorMsg.set('');
  }

  private resetForm(): void {
    this.studentName = '';
    this.studentEmail = '';
    this.collegeName = '';
    this.programName = '';
    this.durationLabel = '';
    this.instructorSelect = '';
    this.customInstructorName = '';
    this.stipendAmount = '';
    this.stipendCycle = 'Monthly';
    this.issueDate = '';
    this.startDate = '';
    this.endDate = '';
    this.performanceSummary = '';
  }

  submitForm(): void {
    if (!this.isFormValid) return;
    this.submitting.set(true);
    this.errorMsg.set('');

    this.letterService.generateLetter({
      letter_type: this.letterType(),
      student_name: this.studentName.trim(),
      student_email: this.studentEmail.trim(),
      college_name: this.collegeName.trim(),
      program_name: this.programName.trim(),
      duration_label: this.durationLabel,
      start_date: this.startDate,
      end_date: this.endDate || undefined,
      issue_date: this.issueDate,
      stipend_amount: this.letterType() === 'offer_stipend' ? this.stipendAmount.trim() : undefined,
      stipend_cycle: this.letterType() === 'offer_stipend' ? this.stipendCycle : undefined,
      instructor_name: this.resolvedInstructorName,
      performance_summary: this.letterType() === 'experience' ? this.performanceSummary.trim() : undefined
    }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showModal.set(false);
        this.resetForm();
        this.loadLetters();
        this.lettersChanged.emit();
        if (res.letter) {
          this.downloadPdf(res.letter);
        }
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMsg.set(err.error?.error || 'Failed to generate letter.');
      }
    });
  }

  downloadPdf(letter: Letter): void {
    this.letterService.downloadLetterPdf(letter.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Raventiq-${letter.letter_number}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: () => alert('Failed to download PDF')
    });
  }

  toggleStatus(letter: Letter): void {
    const newStatus = letter.status === 'valid' ? 'revoked' : 'valid';
    this.letterService.updateLetter(letter.id, { status: newStatus }).subscribe({
      next: () => {
        this.letters.update(list =>
          list.map(item => (item.id === letter.id ? { ...item, status: newStatus } : item))
        );
      },
      error: () => alert('Failed to update status')
    });
  }

  deleteLetter(letter: Letter): void {
    if (confirm(`Permanently delete ${letter.letter_number} for ${letter.student_name}?`)) {
      this.letterService.deleteLetter(letter.id).subscribe({
        next: () => {
          this.loadLetters();
          this.lettersChanged.emit();
        },
        error: () => alert('Failed to delete letter')
      });
    }
  }
}
