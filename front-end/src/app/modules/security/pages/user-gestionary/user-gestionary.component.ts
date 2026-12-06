import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { expandCollapse } from '@fuse/animations/expand-collapse';
import { OverviewUserComponent } from '../../components/user-components/overview-user/overview-user.component';
import { Provider } from '../../models/provider';
import { SecurityService } from '../../services/security.service';




const ELEMENT_DATA: Provider[] = [];


@Component({
  selector: 'app-user-gestionary',
  templateUrl: './user-gestionary.component.html',
  styleUrls: ['./user-gestionary.component.scss'],
  animations: [expandCollapse]
})
export class UserGestionaryComponent implements AfterViewInit{
  displayedColumns: string[] = [
  "id",
  "firstName",
  "lastName",
  "phone",
  "ci",
  "userName",
  "role",
  "isActive",
  'acciones'];
  dataSource = new MatTableDataSource<any>(ELEMENT_DATA);

  @ViewChild(MatPaginator) paginator: MatPaginator

  readonly pageSize = 10;
  isFilterVisible = true;
  panelState: 'expanded' | 'collapsed' = 'expanded';
  searchText = '';
  statusFilter: 'all' | 'active' | 'inactive' = 'all';
  total = 0;

  constructor(private service: SecurityService,
    private router: Router,public dialog: MatDialog) {
  }


  togglePanel() {
    this.isFilterVisible = !this.isFilterVisible;
    this.panelState = this.isFilterVisible ? 'expanded' : 'collapsed';
  }

  applyFilter() {
    // Cambiar el valor dispara filterPredicate; se combina búsqueda + estado
    this.dataSource.filter = `${this.searchText.trim().toLowerCase()}|${this.statusFilter}`;
    this.dataSource.paginator?.firstPage();
  }

  clearFilters() {
    this.searchText = '';
    this.statusFilter = 'all';
    this.applyFilter();
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
  }

  listWarehouse: any[] = [];
  columns: any[] = [];
  actions: any[] = [];
  ngOnInit(): void {
    // Solo usuarios administradores (el endpoint filtra rol = Administrador)
    this.service.getListUserAdmin().subscribe((ele: any) => {
      this.dataSource.data = ele ?? [];
      this.total = this.dataSource.data.length;
      this.applyFilter();
    });
    this.dataSource.filterPredicate = (row: any, filter: string) => {
      const [text, status] = filter.split('|');
      if (status === 'active' && !row.isActive) { return false; }
      if (status === 'inactive' && row.isActive) { return false; }
      if (!text) { return true; }
      const haystack = [row.id, row.firstName, row.lastName, row.phone, row.ci, row.userName]
        .map(v => (v ?? '').toString().toLowerCase()).join(' ');
      return text.split(/\s+/).every(t => haystack.includes(t));
    };
    this.columns = [
      {
        prop: 'Id',
        value: 'id'
      },
      {
        prop: 'Nombre',
        value: 'name'
      },
      {
        prop: 'Descripción',
        value: 'Description'
      },
      {
        prop: 'Ubicación',
        value: 'ubication'
      },
    ];

    this.actions = [
      'Ver',
      'Editar',
      'Eliminar'
    ];
  }



  createNew() {
    this.router.navigate(['security/user/store']);
  }

  update(data: any) {
    this.router.navigate(['security/user/store/' + data.id]);
  }
  
  overView(data:any){
    const dialogRef = this.dialog.open(OverviewUserComponent, {
       data: {id: data.id},
    });
  
    dialogRef.afterClosed().subscribe(result => {
     let tes = result;   
    });
  }

  lowWarehouse(data : any){
    Swal.fire({
      title: 'Seguro que quiere dar de baja?',
      text: "Recuerda que no estas eliminando permanentemente!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, dar de Baja!'
    }).then((result) => {
      if (result.isConfirmed) {

        this.service.lowById(data.id).subscribe((ele)=>{
           this.ngOnInit();
        });

        Swal.fire(
          'Baja Exitosa!',
          'Su cliente se dio de baja exitosamente.',
          'success'
        )
      }
    })
  }

}