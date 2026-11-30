package com.example.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "user_experiences")
@Getter
@Setter
@NoArgsConstructor
@ToString
public class UserExperience {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ToString.Exclude
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, length = 180)
    private String poste;

    @Column(nullable = false, length = 180)
    private String entreprise;

    @Column(name = "annee_debut", nullable = false)
    private Integer anneeDebut;

    @Column(name = "annee_fin")
    private Integer anneeFin;

    @Column(name = "retour_experience", columnDefinition = "TEXT")
    private String retourExperience;
}
