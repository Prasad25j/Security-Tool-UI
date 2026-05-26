import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SecurityGroupRequestDto, SecurityGroupDto, CompanyDto } from '../models/security-group.model';

export type SecurityMode = 'create' | 'modify';

@Injectable({
  providedIn: 'root'
})
export class SecurityStateService {

  private modeSubject = new BehaviorSubject<SecurityMode>('create');
  private guidSubject = new BehaviorSubject<string>('');
  private groupNameSubject = new BehaviorSubject<string>('');
  private payloadSubject = new BehaviorSubject<SecurityGroupRequestDto>(this.createEmptyPayload());

  mode$ = this.modeSubject.asObservable();
  guid$ = this.guidSubject.asObservable();
  groupName$ = this.groupNameSubject.asObservable();
  payload$ = this.payloadSubject.asObservable();

  get currentMode(): SecurityMode { return this.modeSubject.value; }
  get currentGuid(): string { return this.guidSubject.value; }
  get currentGroupName(): string { return this.groupNameSubject.value; }
  get currentPayload(): SecurityGroupRequestDto { return this.payloadSubject.value; }

  setMode(mode: SecurityMode): void {
    this.modeSubject.next(mode);
  }

  setGroupGuid(guid: string): void {
    this.guidSubject.next(guid);
  }

  setGroupName(name: string): void {
    this.groupNameSubject.next(name);
  }

  updatePayload(payload: SecurityGroupRequestDto): void {
    this.payloadSubject.next(payload);
  }

  updateCompanies(companies: CompanyDto[]): void {
    const current = this.currentPayload;
    this.payloadSubject.next({
      securityGroup: {
        ...current.securityGroup,
        companies
      }
    });
  }

  resetState(): void {
    this.modeSubject.next('create');
    this.guidSubject.next('');
    this.groupNameSubject.next('');
    this.payloadSubject.next(this.createEmptyPayload());
  }

  private createEmptyPayload(): SecurityGroupRequestDto {
    return {
      securityGroup: {
        groupName: '',
        companies: []
      }
    };
  }
}
