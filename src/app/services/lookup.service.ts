import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  AsCompany,
  AsAuthPage,
  AsAuthButton,
  AsProduct,
  AsPlan,
  AsTransaction,
  AsInquiryScreen,
  AsWebService
} from '../models/lookup.model';

@Injectable({
  providedIn: 'root'
})
export class LookupService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getCompanies(): Observable<AsCompany[]> {
    return of([
      { companyGuid: 'comp-1', companyName: 'Acme Corp', clientGuid: 'client-1' },
      { companyGuid: 'comp-2', companyName: 'Global Inc', clientGuid: 'client-1' }
    ]).pipe(delay(300));
  }

  getPages(): Observable<AsAuthPage[]> {
    return of([
      { authPageGuid: 'page-1', pageName: 'Dashboard' },
      { authPageGuid: 'page-2', pageName: 'Reports' },
      { authPageGuid: 'page-3', pageName: 'Settings' }
    ]).pipe(delay(300));
  }

  getButtons(): Observable<AsAuthButton[]> {
    return of([
      { authButtonGuid: 'btn-1', buttonName: 'View' },
      { authButtonGuid: 'btn-2', buttonName: 'Edit' },
      { authButtonGuid: 'btn-3', buttonName: 'Delete' }
    ]).pipe(delay(300));
  }

  getProductsByCompany(companyGuid: string): Observable<AsProduct[]> {
    return of([
      { productGuid: 'prod-1', productName: 'Life Insurance', companyGuid },
      { productGuid: 'prod-2', productName: 'Health Insurance', companyGuid }
    ]).pipe(delay(300));
  }

  getPlans(companyGuid: string, productGuid: string): Observable<AsPlan[]> {
    return of([
      { planGuid: 'plan-1', planName: 'Basic Plan', companyGuid, productGuid },
      { planGuid: 'plan-2', planName: 'Premium Plan', companyGuid, productGuid }
    ]).pipe(delay(300));
  }

  getTransactions(planGuid?: string, productGuid?: string): Observable<AsTransaction[]> {
    return of([
      { transactionGuid: 'txn-1', transactionName: 'Issue Policy', planGuid: planGuid || '', productGuid: productGuid || '' },
      { transactionGuid: 'txn-2', transactionName: 'Cancel Policy', planGuid: planGuid || '', productGuid: productGuid || '' }
    ]).pipe(delay(300));
  }

  getInquiryScreens(companyGuid?: string, planGuid?: string): Observable<AsInquiryScreen[]> {
    return of([
      { inquiryScreenGuid: 'inq-1', screenName: 'Policy Details', companyGuid: companyGuid || '', planGuid: planGuid || '', productGuid: '', inquiryScreenNameGuid: 'inq-name-1' },
      { inquiryScreenGuid: 'inq-2', screenName: 'Claim Status', companyGuid: companyGuid || '', planGuid: planGuid || '', productGuid: '', inquiryScreenNameGuid: 'inq-name-2' }
    ]).pipe(delay(300));
  }

  getWebServices(): Observable<AsWebService[]> {
    return of([
      { webServiceGuid: 'ws-1', webServiceName: 'CalculatePremiumAPI' },
      { webServiceGuid: 'ws-2', webServiceName: 'ValidateAddressAPI' }
    ]).pipe(delay(300));
  }
}
