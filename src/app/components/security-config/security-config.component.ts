import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { LookupService } from '../../services/lookup.service';
import { SecurityGroupService } from '../../services/security-group.service';
import { SecurityStateService } from '../../services/security-state.service';
import {
  SecurityGroupRequestDto,
  CompanyDto,
  CompanyPageDto,
  CompanyInquiryDto,
  CompanyWebServiceDto,
  ProductDto,
  ProductPageDto,
  ProductTransactionDto,
  PlanDto,
  PlanPageDto,
  PlanTransactionDto,
  ButtonDto
} from '../../models/security-group.model';
import {
  AsCompany, AsAuthPage, AsAuthButton, AsProduct, AsPlan,
  AsTransaction, AsInquiryScreen, AsWebService
} from '../../models/lookup.model';

interface CompanyConfig {
  company: AsCompany;
  selected: boolean;
  loaded: boolean;
  companyPages: CompanyPageDto[];
  companyInquiries: (CompanyInquiryDto & { name?: string })[];
  companyWebServices: (CompanyWebServiceDto & { name?: string })[];
  products: ProductConfig[];
  plans: PlanConfig[];
  availableProducts: AsProduct[];
  availablePlans: AsPlan[];
}

interface ProductConfig {
  productGuid: string;
  name?: string;
  selected: boolean;
  productPages: CompanyPageDto[];
  productTransactions: (ProductTransactionDto & { name?: string })[];
}

interface PlanConfig {
  planGuid: string;
  name?: string;
  selected: boolean;
  planPages: CompanyPageDto[];
  planTransactions: (PlanTransactionDto & { name?: string })[];
  planInquiries: (CompanyInquiryDto & { name?: string })[];
}

@Component({
  selector: 'app-security-config',
  templateUrl: './security-config.component.html',
  styleUrls: ['./security-config.component.scss']
})
export class SecurityConfigComponent implements OnInit {
  // Master data
  allCompanies: AsCompany[] = [];
  allPages: AsAuthPage[] = [];
  allButtons: AsAuthButton[] = [];
  allWebServices: AsWebService[] = [];

  // Company configs state
  companyConfigs: CompanyConfig[] = [];

  // State
  mode: string = 'create';
  groupName: string = '';
  groupGuid: string = '';
  isLoading = true;
  isSaving = false;
  activeStep = 0; // 0 = company selection, 1 = configuration
  activeCompanyIndex = 0;
  activeTabIndex = 0;

  // Selection state for add-entity dropdowns
  selectedProductToAdd: AsProduct | null = null;
  selectedPlanToAdd: AsPlan | null = null;

  // Existing config for modify mode
  existingPayload: SecurityGroupRequestDto | null = null;

  constructor(
    private router: Router,
    private lookupService: LookupService,
    private securityGroupService: SecurityGroupService,
    private stateService: SecurityStateService
  ) { }

  ngOnInit(): void {
    this.mode = this.stateService.currentMode;
    this.groupGuid = this.stateService.currentGuid;
    this.groupName = this.stateService.currentGroupName;

    // if (!this.groupGuid) {
    //   this.router.navigate(['/security-group']);
    //   return;
    // }

    // Load master data
    forkJoin({
      companies: this.lookupService.getCompanies(),
      pages: this.lookupService.getPages(),
      buttons: this.lookupService.getButtons(),
      webServices: this.lookupService.getWebServices()
    }).subscribe({
      next: (data) => {
        this.allCompanies = data.companies;
        this.allPages = data.pages;
        this.allButtons = data.buttons;
        this.allWebServices = data.webServices;

        // Initialize company configs
        this.companyConfigs = this.allCompanies.map(c => ({
          company: c,
          selected: false,
          loaded: false,
          companyPages: [],
          companyInquiries: [],
          companyWebServices: [],
          products: [],
          plans: [],
          availableProducts: [],
          availablePlans: []
        }));

        // If modify mode, fetch existing config
        if (this.mode === 'modify' && this.groupGuid) {
          this.loadExistingConfig();
        } else {
          this.isLoading = false;
        }
      },
      error: (err) => {
        console.error('Failed to load master data:', err);
        this.isLoading = false;
      }
    });
  }

  private loadExistingConfig(): void {
    this.securityGroupService.getGroupConfig(this.groupGuid).subscribe({
      next: (payload) => {
        this.existingPayload = payload;
        this.groupName = payload.securityGroup.groupName;

        // Pre-select companies that exist in the payload
        if (payload.securityGroup.companies) {
          payload.securityGroup.companies.forEach(payloadCompany => {
            const config = this.companyConfigs.find(c => c.company.companyGuid === payloadCompany.companyGuid);
            if (config) {
              config.selected = true;
            }
          });
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load existing config:', err);
        this.isLoading = false;
      }
    });
  }

  // ── Step 1: Company Selection ──
  toggleCompany(config: CompanyConfig): void {
    config.selected = !config.selected;
  }

  get selectedCompanies(): CompanyConfig[] {
    return this.companyConfigs.filter(c => c.selected);
  }

  proceedToConfiguration(): void {
    if (this.selectedCompanies.length === 0) return;

    // Initialize data for each selected company
    this.selectedCompanies.forEach(config => {
      if (!config.loaded) {
        this.initCompanyConfig(config);
      }
    });

    this.activeStep = 1;
    this.activeCompanyIndex = 0;
  }

  private initCompanyConfig(config: CompanyConfig): void {
    const companyGuid = config.company.companyGuid;

    // Init pages with buttons
    config.companyPages = this.allPages.map(p => ({
      pageGuid: p.authPageGuid,
      name: p.pageName,
      selected: false,
      buttons: this.allButtons.map(b => ({
        buttonGuid: b.authButtonGuid,
        name: b.buttonName,
        selected: false
      }))
    }));

    // Init web services
    config.companyWebServices = this.allWebServices.map(ws => ({
      webServiceGuid: ws.webServiceGuid,
      name: ws.webServiceName,
      selected: false
    }));

    // Load inquiry screens
    this.lookupService.getInquiryScreens(companyGuid).subscribe(screens => {
      config.companyInquiries = screens.map(s => ({
        inquiryScreenNameGuid: s.inquiryScreenGuid,
        name: s.screenName,
        selected: false
      }));
    });

    // Load products
    this.lookupService.getProductsByCompany(companyGuid).subscribe(products => {
      config.availableProducts = products;
    });

    // Apply existing config if in modify mode
    if (this.existingPayload) {
      const existing = this.existingPayload.securityGroup.companies
        .find(c => c.companyGuid === companyGuid);
      if (existing) {
        this.applyExistingCompanyConfig(config, existing);
      }
    }

    config.loaded = true;
  }

  private applyExistingCompanyConfig(config: CompanyConfig, existing: CompanyDto): void {
    // Apply company pages
    existing.companyPages?.forEach(ep => {
      const page = config.companyPages.find(p => p.pageGuid === ep.pageGuid);
      if (page) {
        ep.buttons?.forEach(eb => {
          const btn = page.buttons.find(b => b.buttonGuid === eb.buttonGuid);
          if (btn) btn.selected = true;
        });
        page.selected = page.buttons.every(b => b.selected);
      }
    });

    // Apply inquiries
    setTimeout(() => {
      existing.companyInquiries?.forEach(ei => {
        const inq = config.companyInquiries.find(i => i.inquiryScreenNameGuid === ei.inquiryScreenNameGuid);
        if (inq) inq.selected = true;
      });
    }, 500);

    // Apply web services
    existing.companyWebServices?.forEach(ews => {
      const ws = config.companyWebServices.find(w => w.webServiceGuid === ews.webServiceGuid);
      if (ws) ws.selected = true;
    });
  }

  // ── Product Management ──
  loadProduct(config: CompanyConfig, product: AsProduct): void {
    if (config.products.find(p => p.productGuid === product.productGuid)) return;

    forkJoin({
      txns: this.lookupService.getTransactions(undefined, product.productGuid)
    }).subscribe(res => {
      const newProduct: ProductConfig = {
        productGuid: product.productGuid,
        name: product.productName,
        selected: true,
        productPages: this.allPages.map(p => ({
          pageGuid: p.authPageGuid,
          name: p.pageName,
          selected: false,
          buttons: this.allButtons.map(b => ({
            buttonGuid: b.authButtonGuid,
            name: b.buttonName,
            selected: false
          }))
        })),
        productTransactions: res.txns.map(t => ({
          transactionGuid: t.transactionGuid,
          name: t.transactionName,
          selected: false,
          buttons: this.allButtons.map(b => ({
            buttonGuid: b.authButtonGuid,
            name: b.buttonName,
            selected: false
          }))
        }))
      };

      // Apply existing config if modify mode
      if (this.existingPayload) {
        const existingCompany = this.existingPayload.securityGroup.companies
          .find(c => c.companyGuid === config.company.companyGuid);
        const existingProduct = existingCompany?.products?.find(p => p.productGuid === product.productGuid);
        if (existingProduct) {
          this.applyExistingProductConfig(newProduct, existingProduct);
        }
      }

      config.products.push(newProduct);

      // Load plans for this product
      this.lookupService.getPlans(config.company.companyGuid, product.productGuid).subscribe(plans => {
        config.availablePlans = [...config.availablePlans, ...plans];
      });
    });
  }

  private applyExistingProductConfig(productConfig: ProductConfig, existing: ProductDto): void {
    existing.productPages?.forEach(ep => {
      const page = productConfig.productPages.find(p => p.pageGuid === ep.pageGuid);
      if (page) {
        ep.buttons?.forEach(eb => {
          const btn = page.buttons.find(b => b.buttonGuid === eb.buttonGuid);
          if (btn) btn.selected = true;
        });
        page.selected = page.buttons.every(b => b.selected);
      }
    });

    existing.productTransactions?.forEach(et => {
      const txn = productConfig.productTransactions.find(t => t.transactionGuid === et.transactionGuid);
      if (txn) {
        et.buttons?.forEach(eb => {
          const btn = txn.buttons.find(b => b.buttonGuid === eb.buttonGuid);
          if (btn) btn.selected = true;
        });
        txn.selected = txn.buttons.every(b => b.selected);
      }
    });
  }

  removeProduct(config: CompanyConfig, productGuid: string): void {
    config.products = config.products.filter(p => p.productGuid !== productGuid);
  }

  // Template-safe helpers (avoid arrow functions and assignments in templates)
  isProductAdded(config: CompanyConfig, product: AsProduct): boolean {
    return !!config.products.find(p => p.productGuid === product.productGuid);
  }

  addProductFromSelect(config: CompanyConfig): void {
    if (this.selectedProductToAdd) {
      this.loadProduct(config, this.selectedProductToAdd);
      this.selectedProductToAdd = null;
    }
  }

  onRemoveProduct(event: Event, config: CompanyConfig, productGuid: string): void {
    event.stopPropagation();
    this.removeProduct(config, productGuid);
  }

  // ── Plan Management ──
  loadPlan(config: CompanyConfig, plan: AsPlan): void {
    if (config.plans.find(p => p.planGuid === plan.planGuid)) return;

    forkJoin({
      txns: this.lookupService.getTransactions(plan.planGuid, undefined),
      inqs: this.lookupService.getInquiryScreens(undefined, plan.planGuid)
    }).subscribe(res => {
      const newPlan: PlanConfig = {
        planGuid: plan.planGuid,
        name: plan.planName,
        selected: true,
        planPages: this.allPages.map(p => ({
          pageGuid: p.authPageGuid,
          name: p.pageName,
          selected: false,
          buttons: this.allButtons.map(b => ({
            buttonGuid: b.authButtonGuid,
            name: b.buttonName,
            selected: false
          }))
        })),
        planTransactions: res.txns.map(t => ({
          transactionGuid: t.transactionGuid,
          name: t.transactionName,
          selected: false,
          buttons: this.allButtons.map(b => ({
            buttonGuid: b.authButtonGuid,
            name: b.buttonName,
            selected: false
          }))
        })),
        planInquiries: res.inqs.map(inq => ({
          inquiryScreenNameGuid: inq.inquiryScreenGuid,
          name: inq.screenName,
          selected: false
        }))
      };

      // Apply existing config if modify mode
      if (this.existingPayload) {
        const existingCompany = this.existingPayload.securityGroup.companies
          .find(c => c.companyGuid === config.company.companyGuid);
        const existingPlan = existingCompany?.plans?.find(p => p.planGuid === plan.planGuid);
        if (existingPlan) {
          this.applyExistingPlanConfig(newPlan, existingPlan);
        }
      }

      config.plans.push(newPlan);
    });
  }

  private applyExistingPlanConfig(planConfig: PlanConfig, existing: PlanDto): void {
    existing.planPages?.forEach(ep => {
      const page = planConfig.planPages.find(p => p.pageGuid === ep.pageGuid);
      if (page) {
        ep.buttons?.forEach(eb => {
          const btn = page.buttons.find(b => b.buttonGuid === eb.buttonGuid);
          if (btn) btn.selected = true;
        });
        page.selected = page.buttons.every(b => b.selected);
      }
    });

    existing.planTransactions?.forEach(et => {
      const txn = planConfig.planTransactions.find(t => t.transactionGuid === et.transactionGuid);
      if (txn) {
        et.buttons?.forEach(eb => {
          const btn = txn.buttons.find(b => b.buttonGuid === eb.buttonGuid);
          if (btn) btn.selected = true;
        });
        txn.selected = txn.buttons.every(b => b.selected);
      }
    });

    existing.planInquiries?.forEach(ei => {
      const inq = planConfig.planInquiries.find(i => i.inquiryScreenNameGuid === ei.inquiryScreenNameGuid);
      if (inq) inq.selected = true;
    });
  }

  removePlan(config: CompanyConfig, planGuid: string): void {
    config.plans = config.plans.filter(p => p.planGuid !== planGuid);
  }

  isPlanAdded(config: CompanyConfig, plan: AsPlan): boolean {
    return !!config.plans.find(p => p.planGuid === plan.planGuid);
  }

  addPlanFromSelect(config: CompanyConfig): void {
    if (this.selectedPlanToAdd) {
      this.loadPlan(config, this.selectedPlanToAdd);
      this.selectedPlanToAdd = null;
    }
  }

  onRemovePlan(event: Event, config: CompanyConfig, planGuid: string): void {
    event.stopPropagation();
    this.removePlan(config, planGuid);
  }

  // ── Toggle Helpers ──
  togglePageAll(page: CompanyPageDto, checked: boolean): void {
    page.selected = checked;
    page.buttons.forEach(b => b.selected = checked);
  }

  onButtonChange(page: CompanyPageDto): void {
    page.selected = page.buttons.every(b => b.selected);
  }

  toggleTxnAll(txn: any, checked: boolean): void {
    txn.selected = checked;
    txn.buttons.forEach((b: ButtonDto) => b.selected = checked);
  }

  onTxnButtonChange(txn: any): void {
    txn.selected = txn.buttons.every((b: ButtonDto) => b.selected);
  }

  isPageIndeterminate(page: CompanyPageDto): boolean {
    const selected = page.buttons.filter(b => b.selected).length;
    return selected > 0 && selected < page.buttons.length;
  }

  isTxnIndeterminate(txn: any): boolean {
    const selected = txn.buttons.filter((b: ButtonDto) => b.selected).length;
    return selected > 0 && selected < txn.buttons.length;
  }

  // ── Build Payload & Save ──
  buildPayload(): SecurityGroupRequestDto {
    const companies: CompanyDto[] = this.selectedCompanies.map(config => {
      // Filter pages that have at least one button selected
      const companyPages = config.companyPages
        .filter(p => p.buttons.some(b => b.selected))
        .map(p => ({
          pageGuid: p.pageGuid,
          buttons: p.buttons.filter(b => b.selected).map(b => ({ buttonGuid: b.buttonGuid }))
        }));

      const companyInquiries = config.companyInquiries
        .filter(i => i.selected)
        .map(i => ({ inquiryScreenNameGuid: i.inquiryScreenNameGuid }));

      const companyWebServices = config.companyWebServices
        .filter(w => w.selected)
        .map(w => ({ webServiceGuid: w.webServiceGuid }));

      const products = config.products
        .filter(prod => prod.selected)
        .map(prod => ({
          productGuid: prod.productGuid,
          productPages: prod.productPages
            .filter(p => p.buttons.some(b => b.selected))
            .map(p => ({
              pageGuid: p.pageGuid,
              buttons: p.buttons.filter(b => b.selected).map(b => ({ buttonGuid: b.buttonGuid }))
            })),
          productTransactions: prod.productTransactions
            .filter(t => t.buttons.some(b => b.selected))
            .map(t => ({
              transactionGuid: t.transactionGuid,
              buttons: t.buttons.filter(b => b.selected).map(b => ({ buttonGuid: b.buttonGuid }))
            }))
        }));

      const plans = config.plans
        .filter(plan => plan.selected)
        .map(plan => ({
          planGuid: plan.planGuid,
          planPages: plan.planPages
            .filter(p => p.buttons.some(b => b.selected))
            .map(p => ({
              pageGuid: p.pageGuid,
              buttons: p.buttons.filter(b => b.selected).map(b => ({ buttonGuid: b.buttonGuid }))
            })),
          planTransactions: plan.planTransactions
            .filter(t => t.buttons.some(b => b.selected))
            .map(t => ({
              transactionGuid: t.transactionGuid,
              buttons: t.buttons.filter(b => b.selected).map(b => ({ buttonGuid: b.buttonGuid }))
            })),
          planInquiries: plan.planInquiries
            .filter(i => i.selected)
            .map(i => ({ inquiryScreenNameGuid: i.inquiryScreenNameGuid }))
        }));

      return {
        companyGuid: config.company.companyGuid,
        companyPages,
        companyInquiries,
        companyWebServices,
        products,
        plans
      };
    });

    return {
      securityGroup: {
        securityGroupGuid: this.groupGuid || undefined,
        groupName: this.groupName,
        companies
      }
    };
  }

  save(): void {
    this.isSaving = true;
    const payload = this.buildPayload();

    console.log('Saving Payload:', JSON.stringify(payload, null, 2));

    // Update central state
    this.stateService.updatePayload(payload);

    this.securityGroupService.saveGroupConfig(payload).subscribe({
      next: (result) => {
        this.isSaving = false;
        console.log('Save successful:', result);
        // Navigate back or show success
        this.router.navigate(['/security-group']);
      },
      error: (err) => {
        this.isSaving = false;
        console.error('Save error:', err);
      }
    });
  }

  backToCompanySelection(): void {
    this.activeStep = 0;
  }

  // Track by functions for ngFor performance
  trackByGuid(index: number, item: any): string {
    return item.pageGuid || item.buttonGuid || item.productGuid || item.planGuid || item.transactionGuid || index;
  }

  trackByCompanyGuid(index: number, item: CompanyConfig): string {
    return item.company.companyGuid;
  }
}
