import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { SecurityGroupRequestDto, SecurityGroupDto } from '../models/security-group.model';

@Injectable({
  providedIn: 'root'
})
export class SecurityGroupService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /**
   * Create a new security group by name.
   */
  createGroup(groupName: string): Observable<{ guid: string }> {
    return of({ guid: 'mock-guid-' + Math.random().toString(36).substr(2, 9) }).pipe(delay(500));
  }

  /**
   * Get a list of all existing security groups.
   */
  getAllGroups(): Observable<SecurityGroupDto[]> {
    return of([
      { securityGroupGuid: 'mock-1', groupName: 'Admin Group', companies: [] },
      { securityGroupGuid: 'mock-2', groupName: 'Read Only Users', companies: [] },
      { securityGroupGuid: 'mock-3', groupName: 'Underwriters', companies: [] }
    ]).pipe(delay(500));
  }

  /**
   * Fetch the full deeply-nested security configuration for a group.
   */
  getGroupConfig(guid: string): Observable<SecurityGroupRequestDto> {
    return of({
      securityGroup: {
        securityGroupGuid: guid,
        groupName: 'Mock Group',
        companies: []
      }
    } as SecurityGroupRequestDto).pipe(delay(500));
  }

  /**
   * Save (submit) the full security group configuration payload.
   */
  saveGroupConfig(request: SecurityGroupRequestDto): Observable<string[]> {
    console.log('Mocked API Save:', request);
    return of(['Successfully saved mock data']).pipe(delay(500));
  }
}
