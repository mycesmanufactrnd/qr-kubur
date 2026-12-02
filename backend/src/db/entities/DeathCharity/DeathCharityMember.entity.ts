// @ts-nocheck
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
  OneToOne,
  UpdateDateColumn,
  JoinColumn,
  BeforeInsert,
  BeforeUpdate,
  Index,
} from "typeorm";
import { DeathCharity } from "./DeathCharity.entity.js";
import { DeathCharityPayment } from "./DeathCharityPayment.entity.js";
import { DeathCharityDependent } from "./DeathCharityDependent.entity.js";
import { DeathCharityClaim } from "./DeathCharityClaim.entity.js";
import { AuditableEntity } from "../ExtendsEntity/AuditableEntity.js";
import { Mosque } from "../Mosque.entity.js";
import { Organisation } from "../Organisation.entity.js";
import { DeadPerson } from "../DeadPerson.entity.js";
import {
  encryptField,
  decryptField,
  hashForSearch,
} from "../../../helpers/cryptoHelper.js";

@Entity("deathcharitymember")
export class DeathCharityMember extends AuditableEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => DeathCharity, (deathcharity) => deathcharity.members, {
    nullable: true,
    onDelete: "SET NULL",
  })
  deathcharity?: DeathCharity | null;

  @OneToMany(() => DeathCharityPayment, (payments) => payments.member)
  payments?: DeathCharityPayment[];

  @OneToMany(() => DeathCharityDependent, (dependents) => dependents.member)
  dependents?: DeathCharityDependent[];

  @OneToMany(() => DeathCharityClaim, (claims) => claims.member)
  claims?: DeathCharityClaim[];

  @Column("varchar", { length: 255 })
  fullname!: string;

  @Column("varchar", {
    length: 255,
    nullable: true,
    transformer: {
      to: (value?: string | null) => (value ? encryptField(value) : value),
      from: (value?: string | null) => (value ? decryptField(value) : value),
    },
  })
  icnumber?: string | null;

  // kept in sync automatically
  // used for exact-match search since the encrypted
  @Column("varchar", { length: 64, nullable: true })
  icnumberhash?: string | null;

  // run before the icnumber transformer encrypts the value (for search)
  @BeforeInsert()
  @BeforeUpdate()
  setIcNumberHash() {
    this.icnumberhash = this.icnumber ? hashForSearch(this.icnumber) : null;
  }

  @Column("varchar", {
    length: 255,
    nullable: true,
    transformer: {
      to: (value?: string | null) => (value ? encryptField(value) : value),
      from: (value?: string | null) => (value ? decryptField(value) : value),
    },
  })
  phone?: string;

  @Column("varchar", {
    length: 255,
    nullable: true,
    transformer: {
      to: (value?: string | null) => (value ? encryptField(value) : value),
      from: (value?: string | null) => (value ? decryptField(value) : value),
    },
  })
  email?: string;

  @Column("text", {
    nullable: true,
    transformer: {
      to: (value?: string | null) => (value ? encryptField(value) : value),
      from: (value?: string | null) => (value ? decryptField(value) : value),
    },
  })
  address?: string;

  @Column("boolean", { default: false })
  isdeceased!: boolean;

  @Column("integer", { nullable: true })
  mosqueId?: number | null;

  @ManyToOne(() => Mosque, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "mosqueId" })
  mosque?: Mosque | null;

  @ManyToOne(() => Organisation, { nullable: true, onDelete: "SET NULL" })
  organisation?: Organisation | null;

  @Column("boolean", { default: false })
  isapproved!: boolean;

  // Set once when the member is approved; updatedat can't stand in for it
  // because any later edit moves it. NULL for members approved before 2026-12-01.
  @Column("timestamp", { nullable: true })
  approvedat?: Date | null;

  // Kariah family registration: a family member points at the main member
  // ("Ahli Utama", the one linked to the Google account). NULL = a main or
  // standalone member. One level only — the router rejects a parent that has
  // a parent of its own.
  @Index()
  @Column("integer", { nullable: true })
  parentId?: number | null;

  @ManyToOne(() => DeathCharityMember, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "parentId" })
  parent?: DeathCharityMember | null;

  // FamilyRelation value (enums.ts) of this member to the main member;
  // NULL for main members. Validated by the router's zod schema.
  @Column("varchar", { length: 20, nullable: true })
  relationship?: string | null;

  @Column("integer", { nullable: true })
  deadpersonId?: number | null;

  @OneToOne(() => DeadPerson, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "deadpersonId" })
  deadperson?: DeadPerson | null;
}
